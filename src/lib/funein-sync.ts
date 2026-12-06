import { connectDB } from "@/lib/mongodb";
import { Room } from "@/models/Room";
import { deriveRoomStatus, ROOM_OPTIONS } from "@/lib/rooms";
import { inferStartAtFromEncoffin } from "@/lib/room-schedule";
import { kstDateKey, parseKstDatetimeLocal, todayKstKey } from "@/lib/time";
import { hashPassword } from "@/lib/auth";
import { generateGuestCredentials } from "@/lib/utils";

/** funein 공개 빈소현황 뷰어 (기본). 계정 있으면 로그인 세션으로 같은 URL을 읽음 */
export const FUNEIN_VIEWER_URL =
  process.env.FUNEIN_VIEWER_URL?.trim() ||
  "https://www.funein.com/ichos/manage/viewer/inner/";

const FUNEIN_ORIGIN = "https://www.funein.com";
/** 관리 현황판 — 입실·입관·발인이 함께 표시됨 */
export const FUNEIN_MANAGE2_URL =
  process.env.FUNEIN_MANAGE2_URL?.trim() ||
  `${FUNEIN_ORIGIN}/ichos/manage2/`;
const FUNEIN_LOGIN_URL = `${FUNEIN_ORIGIN}/login/?next=/ichos/manage2/`;
const FUNEIN_UA =
  process.env.FUNEIN_USER_AGENT?.trim() ||
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

export type FuneinSyncResult = {
  ok: boolean;
  skipped?: boolean;
  reason?: string;
  authUsed?: boolean;
  fetched: number;
  created: number;
  updated: number;
  closed: number;
  /** 지난상가에서 읽은 건수 */
  pastFetched?: number;
  /** 지난상가에서 새로 저장한 건수 */
  pastCreated?: number;
  /** 월별 수집 메모 (예: 2026-11: 12건) */
  pastNotes?: string[];
  errors: string[];
};

/** funein 짧은 이름 → 우리 ROOM_OPTIONS 이름 */
const SHORT_TO_FULL: Record<string, (typeof ROOM_OPTIONS)[number]> = {
  "101호": "101호(특실)",
  "102호": "102호(일반실)",
  "201호": "201호(VIP)",
  "202호": "202호(특실)",
  무빈소1: "무빈소1",
  "무빈소 1": "무빈소1",
  무빈소2: "무빈소2",
  "무빈소 2": "무빈소2",
  무빈소3: "무빈소3",
  "무빈소 3": "무빈소3",
  가족장: "가족장",
  가족장실: "가족장",
  가족장1: "가족장",
  "가족장 1": "가족장",
  "가족 장": "가족장",
};

/** 파싱 시 긴 이름부터 매칭 (무빈소 1 vs 무빈소10 혼동 방지) */
const SHORT_ROOM_KEYS = Object.keys(SHORT_TO_FULL).sort(
  (a, b) => b.length - a.length
);

/** funeinKey용 짧은 이름 정규화 (무빈소 1 → 무빈소1, 가족장1 → 가족장) */
function canonicalShortRoom(shortRoom: string) {
  const full = SHORT_TO_FULL[shortRoom];
  if (full?.startsWith("무빈소") || full === "가족장") return full;
  return shortRoom.replace(/\s+/g, "");
}

/** 알려진 빈소 상세 URL (무빈소·가족장은 현황판 HTML에서 자동 수집) */
const FUNEIN_ROOM_PAGES: Record<string, string> = {
  "101호": "https://www.funein.com/ichos/manage2/room/6295/",
  "102호": "https://www.funein.com/ichos/manage2/room/6297/",
  "201호": "https://www.funein.com/ichos/manage2/room/6299/",
  "202호": "https://www.funein.com/ichos/manage2/room/6301/",
};

function absoluteFuneinUrl(href: string) {
  if (href.startsWith("http")) return href;
  return `${FUNEIN_ORIGIN}${href.startsWith("/") ? "" : "/"}${href}`;
}

/** 현황판·사이드바에서 호실명 ↔ /room/{id}/ 링크를 수집 (무빈소·가족장 포함) */
function discoverRoomPages(html: string): Record<string, string> {
  const out: Record<string, string> = {};
  const normalizeHref = (href: string) => {
    const abs = absoluteFuneinUrl(href);
    return abs.endsWith("/") ? abs : `${abs}/`;
  };
  const setPage = (short: string, href: string) => {
    const canon = canonicalShortRoom(short);
    if (!canon || out[canon]) return;
    out[canon] = normalizeHref(href);
  };

  // <a href=".../room/123/">무빈소1</a> 또는 제목에 호실명이 들어간 링크만 신뢰
  const anchorRe =
    /<a[^>]+href=["']([^"']*\/room\/\d+\/?)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let anchor: RegExpExecArray | null;
  while ((anchor = anchorRe.exec(html))) {
    const text = stripTags(anchor[2]).replace(/\s+/g, "");
    if (!text) continue;
    const matched = SHORT_ROOM_KEYS.find((s) => {
      const key = canonicalShortRoom(s);
      return (
        text === key ||
        text.endsWith(key) ||
        text.endsWith(`_${key}`) ||
        text.includes(`_${key}`) ||
        new RegExp(`(?:^|[^0-9가-힣])${escapeRegExp(key)}(?:$|[^0-9])`).test(
          text
        )
      );
    });
    if (matched) setPage(matched, anchor[1]);
  }

  // title/aria-label 등에 호실명이 있는 경우
  const titledRe =
    /<a[^>]+href=["']([^"']*\/room\/\d+\/?)["'][^>]*(?:title|aria-label)=["']([^"']+)["'][^>]*>/gi;
  let titled: RegExpExecArray | null;
  while ((titled = titledRe.exec(html))) {
    const text = stripTags(titled[2]).replace(/\s+/g, "");
    const matched = SHORT_ROOM_KEYS.find((s) => {
      const key = canonicalShortRoom(s);
      return text === key || text.includes(key);
    });
    if (matched) setPage(matched, titled[1]);
  }

  return out;
}

function roomPagesFor(html?: string | null): Record<string, string> {
  return { ...FUNEIN_ROOM_PAGES, ...(html ? discoverRoomPages(html) : {}) };
}

const EXTRA_SHORT_ROOMS = ["무빈소1", "무빈소2", "무빈소3", "가족장"] as const;

/**
 * 현황판 링크에 없는 무빈소·가족장도 /room/{id}/ 를 열어
 * 페이지 헤더(무빈소1 등)로 URL을 확정한다.
 */
async function resolveExtraRoomPages(
  cookie: string,
  boardHtml: string,
  seed: Record<string, string>
): Promise<Record<string, string>> {
  const pages = { ...seed };
  const missing = EXTRA_SHORT_ROOMS.filter((s) => !pages[s]);
  if (!missing.length) return pages;

  const idSet = new Set<string>();
  for (const m of boardHtml.matchAll(/\/room\/(\d+)\//g)) {
    idSet.add(m[1]);
  }
  for (const url of Object.values(FUNEIN_ROOM_PAGES)) {
    const id = url.match(/\/room\/(\d+)\//)?.[1];
    if (id) idSet.add(id);
  }
  // 101~202호(6295~6301) 다음 홀수 id 후보
  for (let id = 6303; id <= 6325; id += 2) {
    idSet.add(String(id));
  }

  const taken = new Set(
    Object.values(pages).map((u) => u.match(/\/room\/(\d+)\//)?.[1] || "")
  );

  for (const id of idSet) {
    if (!missing.length) break;
    if (taken.has(id)) continue;
    const url = `${FUNEIN_ORIGIN}/ichos/manage2/room/${id}/`;
    const html = await fetchManage2Html(url, cookie);
    if (!html || !/입실시간|고인이름|발인시간/i.test(html)) continue;
    const head = stripTags(html).slice(0, 800).replace(/\s+/g, " ");
    const hit = missing.find((short) => {
      const key = short.replace(/\s+/g, "");
      return (
        head.includes(key) ||
        new RegExp(`(?:^|[^0-9가-힣])${escapeRegExp(key)}(?:$|[^0-9])`).test(
          head
        )
      );
    });
    if (!hit) continue;
    pages[hit] = url;
    taken.add(id);
    missing.splice(missing.indexOf(hit), 1);
  }
  return pages;
}

export type FuneinViewerRoom = {
  shortRoom: string;
  roomName: (typeof ROOM_OPTIONS)[number];
  deceasedName: string;
  hostName: string;
  familyText: string;
  burialPlace: string;
  deceasedPhotoUrl: string;
  /** 입실 (없으면 입관과 동일) */
  startAt: Date;
  /** 입관 */
  encoffinAt: Date;
  /** 발인 */
  farewellAt: Date;
  funeinKey: string;
  /** 지난상가 상세보기 URL (입실 보강용) */
  detailUrl?: string;
};

/** 현황판 폴링 간격(클라이언트 5초). 중복 스크래핑만 막는다. */
/** 현황판 폴링 최소 간격 (페이지가 자주 호출해도 스크랩은 이 주기만) */
const MIN_SYNC_INTERVAL_MS = 60_000;
/** 지난상가는 매 폴링마다 치지 않고  sparingly(10분) 가져온다. */
const MIN_PAST_SYNC_INTERVAL_MS = 10 * 60 * 1000;
const FUNEIN_PAST_FUNERAL_BASE =
  process.env.FUNEIN_PAST_URL?.trim()?.replace(/\?.*$/, "") ||
  `${FUNEIN_ORIGIN}/ichos/manage2/past/funeral/`;
let lastSyncAt = 0;
let lastPastSyncAt = 0;
let syncing: Promise<FuneinSyncResult> | null = null;

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

function decodeHtml(raw: string) {
  return raw
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function stripTags(html: string) {
  return decodeHtml(html.replace(/<[^>]+>/g, " "))
    .replace(/\u00A0/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n+/g, "\n")
    .trim();
}

/** "12/07 13:00" · "12-06 16:00"(현황판) → KST Date */
export function parseFuneinSlashDateTime(
  value: string,
  now = new Date()
): Date | null {
  const m = value
    .trim()
    .match(/^(\d{1,2})[/-](\d{1,2})\s+(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const month = Number(m[1]);
  const day = Number(m[2]);
  const hour = Number(m[3]);
  const minute = Number(m[4]);
  if (
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31 ||
    hour > 23 ||
    minute > 59
  ) {
    return null;
  }

  const year = Number(todayKstKey(now).slice(0, 4));
  const build = (y: number) =>
    parseKstDatetimeLocal(
      `${y}-${pad2(month)}-${pad2(day)}T${pad2(hour)}:${pad2(minute)}`
    );

  let date = build(year);
  if (!date) return null;

  const dayMs = 24 * 60 * 60 * 1000;
  const diff = date.getTime() - now.getTime();
  if (diff < -90 * dayMs) {
    date = build(year + 1);
  } else if (diff > 300 * dayMs) {
    date = build(year - 1);
  }
  return date;
}

function parseFamilyHtml(html: string): { familyText: string; hostName: string } {
  const lines: string[] = [];
  const re =
    /<span class="relation">([\s\S]*?)<\/span>\s*&nbsp;?\s*([^<]+)/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(html))) {
    const relation = stripTags(match[1]);
    const names = stripTags(match[2]);
    if (!names) continue;
    lines.push(relation ? `${relation} ${names}` : names);
  }
  if (lines.length === 0) {
    const plain = stripTags(html)
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    lines.push(...plain);
  }
  const familyText = lines.join("\n");
  const first = lines[0] || "";
  const namePart = first.replace(/^\S+\s+/, "").split(",")[0]?.trim() || first;
  const hostName = namePart || "상주";
  return { familyText, hostName };
}

export function parseFuneinViewerHtml(
  html: string,
  now = new Date()
): FuneinViewerRoom[] {
  const rows: FuneinViewerRoom[] = [];
  const rowRe =
    /<tr[^>]*>\s*<td class="binso">([\s\S]*?)<\/td>\s*<td class="pics">([\s\S]*?)<\/td>\s*<td class="funeral_family">([\s\S]*?)<\/td>\s*<td class="jangji">([\s\S]*?)<\/td>\s*<td class="times">([\s\S]*?)<\/td>/gi;

  let rowMatch: RegExpExecArray | null;
  while ((rowMatch = rowRe.exec(html))) {
    const [, binsoHtml, picsHtml, familyHtml, jangjiHtml, timesHtml] = rowMatch;
    const shortMatch = binsoHtml.match(
      /class="relation"[^>]*>\s*([^<]+)\s*<\/span>/i
    );
    const shortRaw = stripTags(shortMatch?.[1] || "").trim();
    const shortRoom =
      SHORT_ROOM_KEYS.find(
        (k) => k === shortRaw || k.replace(/\s+/g, "") === shortRaw.replace(/\s+/g, "")
      ) || shortRaw.replace(/\s+/g, "");
    const roomName = SHORT_TO_FULL[shortRoom];
    if (!roomName) continue;

    const deceasedName = stripTags(
      binsoHtml.replace(/<span class="relation">[\s\S]*?<\/span>/i, "")
    )
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean)[0];
    if (!deceasedName) continue;

    const imgMatch = picsHtml.match(/<img[^>]+src=["']([^"']+)["']/i);
    const deceasedPhotoUrl = imgMatch?.[1]?.trim() || "";
    const burialPlace = stripTags(jangjiHtml);
    const { familyText, hostName } = parseFamilyHtml(familyHtml);

    // 공개 뷰어 컬럼은 「입관/발인」 두 시각이다.
    const timeMatches = [
      ...timesHtml.matchAll(/(\d{1,2})[/-](\d{1,2})\s+(\d{1,2}):(\d{2})/g),
    ].map((m) => m[0]);
    const encoffinAt = parseFuneinSlashDateTime(timeMatches[0] || "", now);
    const farewellAt = parseFuneinSlashDateTime(
      timeMatches[1] || timeMatches[0] || "",
      now
    );
    if (!encoffinAt || !farewellAt) continue;
    if (farewellAt.getTime() < encoffinAt.getTime()) continue;

    const shortCanon = canonicalShortRoom(shortRoom);
    const funeinKey = `${shortCanon}|${deceasedName}|${kstDateKey(encoffinAt)}`;

    rows.push({
      shortRoom: shortCanon,
      roomName,
      deceasedName,
      hostName,
      familyText,
      burialPlace,
      deceasedPhotoUrl,
      // 입실은 manage2에서 보강. 없으면 입관 전날 0시(3일장)로 추정.
      startAt: inferStartAtFromEncoffin(encoffinAt),
      encoffinAt,
      farewellAt,
      funeinKey,
    });
  }

  return rows;
}

/** 연월일(+선택 시각) 또는 현황판 MM-DD/MM/DD + 시각(필수) */
const DATETIME_TOKEN =
  "((?:\\d{4}[./-]\\d{1,2}[./-]\\d{1,2}(?:[ T]\\d{1,2}:\\d{2}(?::\\d{2})?)?)|(?:\\d{1,2}[/-]\\d{1,2}[ T]\\d{1,2}:\\d{2}(?::\\d{2})?))";

const BOARD_TIME_RE =
  /(?:\d{4}[./-]\d{1,2}[./-]\d{1,2}|\d{1,2}[/-]\d{1,2})[ T]\d{1,2}:\d{2}/g;

/** 2026-12-07 13:00 / 12/07 13:00 / 12-06 16:00(현황판) / 2026-12-06T13:00 */
function parseFlexibleDateTime(value: string, now = new Date()): Date | null {
  const trimmed = value.trim().replace(/\./g, "-").replace("T", " ");
  const slash = parseFuneinSlashDateTime(trimmed, now);
  if (slash) return slash;
  const withTime = trimmed.match(
    /^(\d{4})-(\d{1,2})-(\d{1,2})\s+(\d{1,2}):(\d{2})(?::\d{2})?$/
  );
  if (withTime) {
    return parseKstDatetimeLocal(
      `${withTime[1]}-${pad2(Number(withTime[2]))}-${pad2(
        Number(withTime[3])
      )}T${pad2(Number(withTime[4]))}:${pad2(Number(withTime[5]))}`
    );
  }
  const dateOnly = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (dateOnly) {
    return parseKstDatetimeLocal(
      `${dateOnly[1]}-${pad2(Number(dateOnly[2]))}-${pad2(
        Number(dateOnly[3])
      )}T00:00`
    );
  }
  return null;
}

function labelPattern(label: string) {
  // 「입실」이 「입관」에 섞이지 않게, 「입관」이 「입관시간」만 보도록
  if (label === "입실") return /입실(?!관)/i;
  if (label === "입관") return /입관/i;
  return new RegExp(label.replace(/\s+/g, "\\s*"), "i");
}

/**
 * manage2 폼은 「입실시간」 라벨 + input value="2026-12-06 16:00" 형태다.
 * 다음 일정 라벨(입관/발인) 앞에서 끊어야 입관 시각을 입실로 오인하지 않는다.
 */
function extractLabeledDateTime(
  html: string,
  labels: string[],
  now: Date,
  stopLabels: string[] = []
): Date | null {
  for (const label of labels) {
    const labelRe = labelPattern(label);
    const labelMatch = labelRe.exec(html);
    if (!labelMatch || labelMatch.index == null) continue;
    const start = labelMatch.index;
    let end = Math.min(html.length, start + 900);
    const afterStart = start + labelMatch[0].length;
    for (const stop of stopLabels) {
      const stopRe = labelPattern(stop);
      const rest = html.slice(afterStart);
      const stopMatch = stopRe.exec(rest);
      if (stopMatch && stopMatch.index != null) {
        end = Math.min(end, afterStart + stopMatch.index);
      }
    }
    const window = html.slice(start, end);

    const namedValue =
      window.match(
        new RegExp(
          `name=["'][^"']*(?:입실|입관|발인|enter|encoffin|farewell)[^"']*["'][^>]*value=["']${DATETIME_TOKEN}["']`,
          "i"
        )
      ) ||
      window.match(
        new RegExp(
          `value=["']${DATETIME_TOKEN}["'][^>]*name=["'][^"']*(?:입실|입관|발인|enter|encoffin|farewell)[^"']*["']`,
          "i"
        )
      );
    if (namedValue?.[1]) {
      const parsed = parseFlexibleDateTime(namedValue[1], now);
      if (parsed) return parsed;
    }

    const valueMatch = window.match(
      new RegExp(`value=["']${DATETIME_TOKEN}["']`, "i")
    );
    if (valueMatch?.[1]) {
      const parsed = parseFlexibleDateTime(valueMatch[1], now);
      if (parsed) return parsed;
    }
    const textMatch = window.match(new RegExp(DATETIME_TOKEN));
    if (textMatch?.[1]) {
      const parsed = parseFlexibleDateTime(textMatch[1], now);
      if (parsed) return parsed;
    }
  }
  return null;
}

type Manage2Schedule = {
  startAt?: Date | null;
  encoffinAt?: Date | null;
  farewellAt?: Date | null;
};

function applyManage2Schedule(
  room: FuneinViewerRoom,
  schedule: Manage2Schedule
): FuneinViewerRoom {
  const encoffinAt = schedule.encoffinAt || room.encoffinAt;
  const farewellAt =
    schedule.farewellAt && schedule.farewellAt >= encoffinAt
      ? schedule.farewellAt
      : room.farewellAt;
  // 상세에서 입실을 못 읽어도 현황판(room.startAt) 값을 절대 추정치로 덮지 않는다.
  const startCandidate =
    (schedule.startAt && schedule.startAt.getTime() <= encoffinAt.getTime()
      ? schedule.startAt
      : null) ||
    (room.startAt && room.startAt.getTime() <= encoffinAt.getTime()
      ? room.startAt
      : null);
  const startAt = startCandidate || inferStartAtFromEncoffin(encoffinAt);
  return { ...room, startAt, encoffinAt, farewellAt };
}

/** input name/id 힌트로 시각 추출 (입실시간 필드 등) */
function extractInputDateTime(
  html: string,
  hints: string[],
  now: Date
): Date | null {
  for (const hint of hints) {
    const re = new RegExp(
      `<input[^>]*(?:name|id)=["'][^"']*${hint}[^"']*["'][^>]*>`,
      "gi"
    );
    let m: RegExpExecArray | null;
    while ((m = re.exec(html))) {
      const tag = m[0];
      const value =
        tag.match(/value=["']([^"']+)["']/i)?.[1] ||
        html.slice(m.index, m.index + 240).match(/value=["']([^"']+)["']/i)?.[1];
      if (!value) continue;
      const parsed = parseFlexibleDateTime(value, now);
      if (parsed) return parsed;
    }
    // value가 name보다 앞에 있는 경우
    const re2 = new RegExp(
      `<input[^>]*value=["']([^"']+)["'][^>]*(?:name|id)=["'][^"']*${hint}[^"']*["'][^>]*>`,
      "gi"
    );
    let m2: RegExpExecArray | null;
    while ((m2 = re2.exec(html))) {
      const parsed = parseFlexibleDateTime(m2[1], now);
      if (parsed) return parsed;
    }
  }
  return null;
}

function extractScheduleFromHtml(html: string, now: Date): Manage2Schedule {
  const startAt =
    extractInputDateTime(
      html,
      ["입실시간", "입실일시", "ipsil", "enter_at", "enterAt", "start_at"],
      now
    ) ||
    extractLabeledDateTime(
      html,
      ["입실시간", "입실일시", "입실 일시", "입실"],
      now,
      ["입관시간", "입관일시", "입관 일시", "입관", "발인시간", "발인일시", "발인"]
    );
  const encoffinAt =
    extractInputDateTime(
      html,
      ["입관시간", "입관일시", "ipgwan", "encoffin", "coffin_at"],
      now
    ) ||
    extractLabeledDateTime(
      html,
      ["입관시간", "입관일시", "입관 일시", "입관"],
      now,
      ["발인시간", "발인일시", "발인", "입실시간", "입실"]
    );
  const farewellAt =
    extractInputDateTime(
      html,
      ["발인시간", "발인일시", "balin", "farewell", "leave_at"],
      now
    ) ||
    extractLabeledDateTime(
      html,
      ["발인시간", "발인일시", "발인 일시", "발인"],
      now,
      ["입실시간", "입실", "입관시간", "입관"]
    );
  return { startAt, encoffinAt, farewellAt };
}

const BOARD_LABELED_TIME =
  "((?:\\d{4}[./-]\\d{1,2}[./-]\\d{1,2}|\\d{1,2}[/-]\\d{1,2})[ T]\\d{1,2}:\\d{2})";

/** 지난상가: 시각 없는 날짜(2026-11-05)도 허용 */
const PAST_DATETIME_TOKEN =
  "((?:\\d{4}[./-]\\d{1,2}[./-]\\d{1,2}|\\d{1,2}[/-]\\d{1,2})(?:[ T]\\d{1,2}:\\d{2}(?::\\d{2})?)?)";

const PAST_TIME_RE = new RegExp(
  `(?:\\d{4}[./-]\\d{1,2}[./-]\\d{1,2}|\\d{1,2}[/-]\\d{1,2})(?:[ T]\\d{1,2}:\\d{2}(?::\\d{2})?)?`,
  "g"
);

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function cleanDeceasedName(raw: string) {
  return stripTags(raw)
    .replace(/^故\s*/u, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 40);
}

/**
 * 현황판(manage2/) 카드 → 고인·입실·입관·발인 전체 목록.
 * 예: 101호 / 故 유근자 / 입실 12-06 16:00 / 입관 12-07 13:00 / 발인 12-08 06:40
 */
export function parseManage2BoardRooms(
  html: string,
  now = new Date()
): FuneinViewerRoom[] {
  const plain = stripTags(html).replace(/\r/g, "");
  const out: FuneinViewerRoom[] = [];
  const seen = new Set<string>();
  const pages = roomPagesFor(html);

  const pushRoom = (
    shortRoom: string,
    deceasedName: string,
    startAt: Date | null,
    encoffinAt: Date | null,
    farewellAt: Date | null
  ) => {
    const roomName = SHORT_TO_FULL[shortRoom];
    const name = cleanDeceasedName(deceasedName);
    if (!roomName || !name || !encoffinAt || !farewellAt) return;
    if (farewellAt.getTime() < encoffinAt.getTime()) return;
    const start =
      startAt && startAt.getTime() <= encoffinAt.getTime()
        ? startAt
        : inferStartAtFromEncoffin(encoffinAt);
    const shortCanon = canonicalShortRoom(shortRoom);
    const funeinKey = `${shortCanon}|${name}|${kstDateKey(encoffinAt)}`;
    if (seen.has(funeinKey)) return;
    seen.add(funeinKey);
    out.push({
      shortRoom: shortCanon,
      roomName,
      deceasedName: name,
      hostName: "상주",
      familyText: "",
      burialPlace: "",
      deceasedPhotoUrl: "",
      startAt: start,
      encoffinAt,
      farewellAt,
      funeinKey,
      detailUrl: pages[shortCanon] || pages[shortRoom],
    });
  };

  for (const shortRoom of SHORT_ROOM_KEYS) {
    const roomId = pages[shortRoom]?.match(/\/room\/(\d+)\//)?.[1];
    const shortRe = escapeRegExp(shortRoom);

    // 1) 평문: 호실 + 故이름 + 입실/입관/발인 (사이에 다른 호실명이 끼면 무시)
    const labeledRe = new RegExp(
      `${shortRe}[^\\n]{0,60}?故\\s*([가-힣A-Za-z·]{2,20})[\\s\\S]{0,500}?입실\\s*${BOARD_LABELED_TIME}[\\s\\S]{0,160}?입관\\s*${BOARD_LABELED_TIME}[\\s\\S]{0,160}?발인\\s*${BOARD_LABELED_TIME}`,
      "gi"
    );
    let labeled: RegExpExecArray | null;
    while ((labeled = labeledRe.exec(plain))) {
      const between = labeled[0].slice(0, labeled[0].search(/故/));
      const crossedOtherRoom = SHORT_ROOM_KEYS.some((other) => {
        const otherCanon = canonicalShortRoom(other);
        if (otherCanon === canonicalShortRoom(shortRoom)) return false;
        return (
          between.includes(otherCanon) ||
          between.includes(other.replace(/\s+/g, ""))
        );
      });
      if (crossedOtherRoom) continue;
      pushRoom(
        shortRoom,
        labeled[1],
        parseFlexibleDateTime(labeled[2], now),
        parseFlexibleDateTime(labeled[3], now),
        parseFlexibleDateTime(labeled[4], now)
      );
    }

    // 2) 호실 상세 링크 주변 HTML 카드 (해당 호실명이 카드 안에 있어야 함)
    if (!roomId) continue;
    const cardRe = new RegExp(
      `href=["'][^"']*/room/${roomId}/["'][\\s\\S]{0,2500}`,
      "gi"
    );
    let card: RegExpExecArray | null;
    while ((card = cardRe.exec(html))) {
      const chunk = card[0];
      const chunkPlain = stripTags(chunk).replace(/\s+/g, " ");
      if (
        !chunkPlain.includes(shortRoom) &&
        !chunkPlain.includes(canonicalShortRoom(shortRoom))
      ) {
        continue;
      }
      // 다음 다른 호실 카드가 끼어 있으면 그 앞에서 끊기
      let cut = chunk;
      for (const other of SHORT_ROOM_KEYS) {
        if (canonicalShortRoom(other) === canonicalShortRoom(shortRoom)) {
          continue;
        }
        const otherId = pages[canonicalShortRoom(other)]?.match(
          /\/room\/(\d+)\//
        )?.[1];
        if (!otherId || otherId === roomId) continue;
        const otherAt = chunk.search(
          new RegExp(`href=["'][^"']*/room/${otherId}/`, "i")
        );
        if (otherAt > 0) cut = cut.slice(0, otherAt);
      }
      const cutPlain = stripTags(cut);
      const nameMatch =
        cutPlain.match(/故\s*([가-힣A-Za-z·]{2,20})/) ||
        cut.match(/故\s*([가-힣A-Za-z·]{2,20})/);
      if (!nameMatch) continue;
      const roomLabel = canonicalShortRoom(shortRoom);
      const roomAt = cutPlain.search(new RegExp(escapeRegExp(roomLabel), "i"));
      const goAt = cutPlain.search(/故/);
      if (roomAt < 0 || goAt < 0 || goAt < roomAt) continue;
      const betweenRoomAndName = cutPlain.slice(roomAt + roomLabel.length, goAt);
      if (
        SHORT_ROOM_KEYS.some((other) => {
          const otherCanon = canonicalShortRoom(other);
          if (otherCanon === roomLabel) return false;
          return betweenRoomAndName.includes(otherCanon);
        })
      ) {
        continue;
      }
      const fromHtml = extractScheduleFromHtml(cut, now);
      let startAt = fromHtml.startAt;
      let encoffinAt = fromHtml.encoffinAt;
      let farewellAt = fromHtml.farewellAt;
      if (!startAt || !encoffinAt || !farewellAt) {
        const times = [...cut.matchAll(BOARD_TIME_RE)]
          .map((m) => parseFlexibleDateTime(m[0], now))
          .filter((d): d is Date => !!d);
        if (times.length >= 3) {
          startAt = startAt || times[0];
          encoffinAt = encoffinAt || times[1];
          farewellAt = farewellAt || times[2];
        }
      }
      pushRoom(
        shortRoom,
        nameMatch[1],
        startAt ?? null,
        encoffinAt ?? null,
        farewellAt ?? null
      );
    }
  }

  return out;
}

/**
 * 현황판(manage2/) 카드 형식 — 호실별 시각만 (뷰어 보강용)
 */
function parseManage2BoardSchedules(
  html: string,
  now: Date
): Map<string, Manage2Schedule> {
  const map = new Map<string, Manage2Schedule>();
  for (const room of parseManage2BoardRooms(html, now)) {
    map.set(room.shortRoom, {
      startAt: room.startAt,
      encoffinAt: room.encoffinAt,
      farewellAt: room.farewellAt,
    });
  }
  return map;
}

function looksLikeLoginPage(html: string) {
  return (
    /name=["']password["']/i.test(html) &&
    (/name=["']csrfmiddlewaretoken["']/i.test(html) ||
      /login/i.test(html)) &&
    !/지난상가|past\/funeral|101호|무빈소|가족장/i.test(html)
  );
}

async function fetchManage2Html(
  url: string,
  cookie: string
): Promise<string | null> {
  try {
    const res = await fetch(url, {
      cache: "no-store",
      headers: {
        "User-Agent": FUNEIN_UA,
        Accept: "text/html,application/xhtml+xml,application/json",
        Cookie: cookie,
        Referer: FUNEIN_MANAGE2_URL,
      },
    });
    if (!res.ok) return null;
    const html = await res.text();
    if (looksLikeLoginPage(html)) return null;
    return html;
  } catch {
    return null;
  }
}

/**
 * 1) 현황판(manage2/)에서 입실·입관·발인 보강
 * 2) 부족하면 빈소 상세(room/…)에서 추가 보강
 */
async function enrichFromManage2(
  rooms: FuneinViewerRoom[],
  cookie: string,
  now: Date
): Promise<FuneinViewerRoom[]> {
  if (!cookie) return rooms;

  const boardHtml = await fetchManage2Html(FUNEIN_MANAGE2_URL, cookie);
  const pages = roomPagesFor(boardHtml);
  const boardSchedules = boardHtml
    ? parseManage2BoardSchedules(boardHtml, now)
    : new Map<string, Manage2Schedule>();

  const out: FuneinViewerRoom[] = [];
  for (const room of rooms) {
    let next = room;
    const fromBoard = boardSchedules.get(room.shortRoom);
    const detailUrl =
      room.detailUrl || pages[room.shortRoom] || FUNEIN_ROOM_PAGES[room.shortRoom];
    // 현황판을 정본으로 두고, 빈 값은 빈소 상세(입실시간 input)로 채운다.
    let detail: Manage2Schedule = {};
    if (detailUrl) {
      const detailHtml = await fetchManage2Html(detailUrl, cookie);
      if (detailHtml) detail = extractScheduleFromHtml(detailHtml, now);
    }
    next = applyManage2Schedule(next, {
      startAt: fromBoard?.startAt || detail.startAt,
      encoffinAt: fromBoard?.encoffinAt || detail.encoffinAt,
      farewellAt: fromBoard?.farewellAt || detail.farewellAt,
    });
    if (detailUrl) next = { ...next, detailUrl };

    // 여전히 입실이 입관과 같으면 3일장 추정(최후 수단)
    if (Math.abs(next.startAt.getTime() - next.encoffinAt.getTime()) < 60_000) {
      next = {
        ...next,
        startAt: inferStartAtFromEncoffin(next.encoffinAt),
      };
    }
    out.push(next);
  }
  return out;
}

function mergeSetCookie(jar: Map<string, string>, res: Response) {
  const raw =
    typeof res.headers.getSetCookie === "function"
      ? res.headers.getSetCookie()
      : [];
  const fallback = res.headers.get("set-cookie");
  const list = raw.length ? raw : fallback ? [fallback] : [];
  for (const item of list) {
    const part = item.split(";")[0]?.trim();
    if (!part) continue;
    const eq = part.indexOf("=");
    if (eq <= 0) continue;
    jar.set(part.slice(0, eq), part.slice(eq + 1));
  }
}

function cookieHeader(jar: Map<string, string>) {
  return [...jar.entries()].map(([k, v]) => `${k}=${v}`).join("; ");
}

export function hasFuneinCredentials() {
  return Boolean(
    process.env.FUNEIN_USERNAME?.trim() && process.env.FUNEIN_PASSWORD?.trim()
  );
}

function looksLikeFuneinLoginHtml(html: string) {
  return (
    /name=["']password["']/i.test(html) &&
    /name=["']username["']/i.test(html) &&
    /csrfmiddlewaretoken/i.test(html)
  );
}

/** Django 로그인 후 세션 쿠키 문자열. 계정 없으면 빈 문자열. */
export async function loginFuneinSession(): Promise<string> {
  const username = process.env.FUNEIN_USERNAME?.trim();
  const password = process.env.FUNEIN_PASSWORD?.trim();
  if (!username || !password) return "";

  const jar = new Map<string, string>();
  const loginPage = await fetch(FUNEIN_LOGIN_URL, {
    cache: "no-store",
    redirect: "follow",
    headers: {
      "User-Agent": FUNEIN_UA,
      Accept: "text/html,application/xhtml+xml",
      "Accept-Language": "ko-KR,ko;q=0.9,en;q=0.8",
    },
  });
  mergeSetCookie(jar, loginPage);
  const loginHtml = await loginPage.text();
  const csrf =
    loginHtml.match(/name="csrfmiddlewaretoken"\s+value="([^"]+)"/i)?.[1] ||
    loginHtml.match(/value="([^"]+)"\s+name="csrfmiddlewaretoken"/i)?.[1] ||
    jar.get("csrftoken");
  if (!csrf) {
    throw new Error("funein 로그인 CSRF 토큰을 찾지 못했습니다.");
  }
  // 폼의 fingerprint는 비어 있는 경우가 많아, 브라우저와 같이 UUID를 넣는다.
  const fingerprint = crypto.randomUUID().replace(/-/g, "");

  const body = new URLSearchParams({
    csrfmiddlewaretoken: csrf,
    username,
    password,
    fingerprint,
  });

  let post = await fetch(FUNEIN_LOGIN_URL, {
    method: "POST",
    cache: "no-store",
    redirect: "manual",
    headers: {
      "User-Agent": FUNEIN_UA,
      Accept: "text/html,application/xhtml+xml",
      "Accept-Language": "ko-KR,ko;q=0.9,en;q=0.8",
      "Content-Type": "application/x-www-form-urlencoded",
      Origin: FUNEIN_ORIGIN,
      Referer: FUNEIN_LOGIN_URL,
      Cookie: cookieHeader(jar),
    },
    body,
  });
  mergeSetCookie(jar, post);

  // 302/303이면 Location을 따라가며 세션 쿠키를 모은다.
  let hops = 0;
  while (
    hops < 5 &&
    (post.status === 301 ||
      post.status === 302 ||
      post.status === 303 ||
      post.status === 307 ||
      post.status === 308)
  ) {
    const loc = post.headers.get("location");
    if (!loc) break;
    const nextUrl = loc.startsWith("http")
      ? loc
      : `${FUNEIN_ORIGIN}${loc.startsWith("/") ? "" : "/"}${loc}`;
    post = await fetch(nextUrl, {
      cache: "no-store",
      redirect: "manual",
      headers: {
        "User-Agent": FUNEIN_UA,
        Accept: "text/html,application/xhtml+xml",
        "Accept-Language": "ko-KR,ko;q=0.9,en;q=0.8",
        Cookie: cookieHeader(jar),
        Referer: FUNEIN_LOGIN_URL,
      },
    });
    mergeSetCookie(jar, post);
    hops++;
  }

  const hasSession = [...jar.keys()].some((k) =>
    /sessionid|session/i.test(k)
  );

  if (post.status === 200) {
    const html = await post.text();
    if (looksLikeFuneinLoginHtml(html) || !hasSession) {
      throw new Error(
        "funein 로그인에 실패했습니다. Render의 FUNEIN_USERNAME/PASSWORD를 확인하세요."
      );
    }
  } else if (post.status >= 400) {
    throw new Error(`funein 로그인 응답 오류 (${post.status})`);
  } else if (!hasSession) {
    throw new Error(
      "funein 로그인 세션 쿠키를 받지 못했습니다. FUNEIN_USERNAME/PASSWORD를 확인하세요."
    );
  }

  return cookieHeader(jar);
}

export async function fetchFuneinViewerRooms(
  now = new Date()
): Promise<{ rooms: FuneinViewerRoom[]; authUsed: boolean }> {
  const jarCookie = hasFuneinCredentials()
    ? await loginFuneinSession()
    : "";
  const authUsed = Boolean(jarCookie);

  const res = await fetch(FUNEIN_VIEWER_URL, {
    cache: "no-store",
    headers: {
      "User-Agent": FUNEIN_UA,
      Accept: "text/html,application/xhtml+xml",
      "Accept-Language": "ko-KR,ko;q=0.9,en;q=0.8",
      ...(jarCookie ? { Cookie: jarCookie, Referer: FUNEIN_LOGIN_URL } : {}),
    },
  });
  if (!res.ok) {
    throw new Error(`funein 뷰어 응답 오류 (${res.status})`);
  }
  const html = await res.text();
  if (/name="password"/i.test(html) && /login/i.test(html)) {
    throw new Error(
      authUsed
        ? "funein 로그인 후에도 뷰어 대신 로그인 페이지가 반환되었습니다."
        : "funein 뷰어가 로그인 페이지로 리다이렉트되었습니다. FUNEIN_USERNAME/PASSWORD를 설정하세요."
    );
  }
  let rooms = parseFuneinViewerHtml(html, now);
  if (jarCookie) {
    rooms = await enrichFromManage2(rooms, jarCookie, now);
  }
  return { rooms, authUsed };
}

/**
 * 현황판(manage2/)을 정본으로 읽는다. 사진·상주는 공개 뷰어로 보강.
 */
export async function fetchManage2BoardRooms(
  now = new Date()
): Promise<{ rooms: FuneinViewerRoom[]; authUsed: boolean }> {
  if (!hasFuneinCredentials()) {
    return { rooms: [], authUsed: false };
  }
  const cookie = await loginFuneinSession();
  if (!cookie) return { rooms: [], authUsed: false };

  const boardHtml = await fetchManage2Html(FUNEIN_MANAGE2_URL, cookie);
  if (!boardHtml) {
    throw new Error(
      "funein 현황판을 가져오지 못했습니다. FUNEIN_USERNAME/PASSWORD·권한을 확인하세요."
    );
  }

  let rooms = parseManage2BoardRooms(boardHtml, now);
  const pages = await resolveExtraRoomPages(
    cookie,
    boardHtml,
    roomPagesFor(boardHtml)
  );

  // 빈소 상세(입실시간·입관시간·발인시간 폼)에서 보강 — 무빈소·가족장 포함
  const enriched: FuneinViewerRoom[] = [];
  const seenShort = new Set<string>();
  for (const room of rooms) {
    const detailUrl =
      room.detailUrl || pages[room.shortRoom] || FUNEIN_ROOM_PAGES[room.shortRoom];
    if (!detailUrl) {
      enriched.push(room);
      seenShort.add(room.shortRoom);
      continue;
    }
    const detailHtml = await fetchManage2Html(detailUrl, cookie);
    if (!detailHtml) {
      enriched.push({ ...room, detailUrl });
      seenShort.add(room.shortRoom);
      continue;
    }
    const fromForm = parseManage2DetailForm(detailHtml, now, {
      shortRoom: room.shortRoom,
      deceasedName: room.deceasedName,
    });
    const detail = fromForm
      ? {
          startAt: fromForm.startAt,
          encoffinAt: fromForm.encoffinAt,
          farewellAt: fromForm.farewellAt,
        }
      : extractScheduleFromHtml(detailHtml, now);
    let next = applyManage2Schedule(room, detail);
    next = { ...next, detailUrl };
    // 상세 입실이 입관과 같으면(오인) 현황판에서 읽은 입실을 유지
    if (
      room.startAt &&
      next.encoffinAt &&
      Math.abs(next.startAt.getTime() - next.encoffinAt.getTime()) < 60_000 &&
      Math.abs(room.startAt.getTime() - next.encoffinAt.getTime()) >= 60_000
    ) {
      next = { ...next, startAt: room.startAt };
    }
    if (fromForm?.deceasedName) {
      next = {
        ...next,
        deceasedName: fromForm.deceasedName,
        burialPlace: fromForm.burialPlace || next.burialPlace,
        deceasedPhotoUrl: fromForm.deceasedPhotoUrl || next.deceasedPhotoUrl,
        funeinKey: `${canonicalShortRoom(room.shortRoom)}|${fromForm.deceasedName}|${kstDateKey(next.encoffinAt)}`,
      };
    }
    enriched.push(next);
    seenShort.add(room.shortRoom);
  }

  // 현황판 파싱에 빠진 호실(무빈소1 윤명호 등)도 상세폼에서 직접 수집
  for (const [shortRoom, detailUrl] of Object.entries(pages)) {
    if (seenShort.has(shortRoom) || seenShort.has(canonicalShortRoom(shortRoom))) {
      continue;
    }
    const detailHtml = await fetchManage2Html(detailUrl, cookie);
    if (!detailHtml) continue;
    const detailed = parseManage2DetailForm(detailHtml, now, { shortRoom });
    if (!detailed) continue;
    enriched.push({ ...detailed, detailUrl });
    seenShort.add(detailed.shortRoom);
  }
  rooms = enriched;

  // 공개 뷰어로 영정·상주·장지 보강 (실패해도 현황판 일정은 유지)
  try {
    const res = await fetch(FUNEIN_VIEWER_URL, {
      cache: "no-store",
      headers: {
        "User-Agent": FUNEIN_UA,
        Accept: "text/html,application/xhtml+xml",
        Cookie: cookie,
        Referer: FUNEIN_MANAGE2_URL,
      },
    });
    if (res.ok) {
      const viewerRooms = parseFuneinViewerHtml(await res.text(), now);
      rooms = rooms.map((room) => {
        const match =
          viewerRooms.find(
            (v) =>
              v.shortRoom === room.shortRoom &&
              (v.deceasedName === room.deceasedName ||
                v.deceasedName.includes(room.deceasedName) ||
                room.deceasedName.includes(v.deceasedName))
          ) || viewerRooms.find((v) => v.shortRoom === room.shortRoom);
        if (!match) return room;
        return {
          ...room,
          hostName: match.hostName || room.hostName,
          familyText: match.familyText || room.familyText,
          burialPlace: match.burialPlace || room.burialPlace,
          deceasedPhotoUrl: match.deceasedPhotoUrl || room.deceasedPhotoUrl,
        };
      });
    }
  } catch {
    /* 뷰어 보강 실패는 무시 */
  }

  return { rooms, authUsed: true };
}

function pastFuneralUrl(year: number, month: number) {
  const base = FUNEIN_PAST_FUNERAL_BASE.endsWith("/")
    ? FUNEIN_PAST_FUNERAL_BASE
    : `${FUNEIN_PAST_FUNERAL_BASE}/`;
  return `${base}?year=${year}&month=${month}`;
}

/** KST 기준 최근 N개월 (현재 달 포함) */
function recentYearMonths(now: Date, count = 3): { year: number; month: number }[] {
  const key = todayKstKey(now);
  let year = Number(key.slice(0, 4));
  let month = Number(key.slice(5, 7));
  const out: { year: number; month: number }[] = [];
  for (let i = 0; i < count; i++) {
    out.push({ year, month });
    month -= 1;
    if (month < 1) {
      month = 12;
      year -= 1;
    }
  }
  return out;
}

/** 지난상가 수집 대상 월: 2026-07부터 현재 월까지 (+ 최근 N개월 여유) */
function pastSyncYearMonths(now: Date, count: number): { year: number; month: number }[] {
  const map = new Map<string, { year: number; month: number }>();
  for (const item of recentYearMonths(now, count)) {
    map.set(`${item.year}-${pad2(item.month)}`, item);
  }
  // 사용자 요청: 2026-07 ~ 현재(오늘)까지 백업
  const today = todayKstKey(now);
  const endYear = Number(today.slice(0, 4));
  const endMonth = Number(today.slice(5, 7));
  let y = 2026;
  let m = 7;
  while (y < endYear || (y === endYear && m <= endMonth)) {
    map.set(`${y}-${pad2(m)}`, { year: y, month: m });
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  return [...map.values()].sort((a, b) =>
    a.year === b.year ? b.month - a.month : b.year - a.year
  );
}

function refDateForMonth(year: number, month: number) {
  return parseKstDatetimeLocal(`${year}-${pad2(month)}-15T12:00`) || new Date();
}

function pushPastRoom(
  out: FuneinViewerRoom[],
  seen: Set<string>,
  shortRoom: string,
  deceasedRaw: string,
  startAt: Date | null,
  encoffinAt: Date | null,
  farewellAt: Date | null
) {
  const roomName = SHORT_TO_FULL[shortRoom];
  const deceasedName = cleanDeceasedName(deceasedRaw);
  if (!roomName || !deceasedName || !encoffinAt || !farewellAt) return;
  if (farewellAt.getTime() < encoffinAt.getTime()) return;
  const start =
    startAt && startAt.getTime() <= encoffinAt.getTime()
      ? startAt
      : inferStartAtFromEncoffin(encoffinAt);
  const shortCanon = canonicalShortRoom(shortRoom);
  const funeinKey = `${shortCanon}|${deceasedName}|${kstDateKey(encoffinAt)}`;
  if (seen.has(funeinKey)) return;
  seen.add(funeinKey);
  out.push({
    shortRoom: shortCanon,
    roomName,
    deceasedName,
    hostName: "상주",
    familyText: "",
    burialPlace: "",
    deceasedPhotoUrl: "",
    startAt: start,
    encoffinAt,
    farewellAt,
    funeinKey,
  });
}

function collectPastTimes(text: string, refDate: Date): Date[] {
  return [...text.matchAll(PAST_TIME_RE)]
    .map((tm) => parseFlexibleDateTime(tm[0], refDate))
    .filter((d): d is Date => !!d);
}

function parsePastJsonPayload(
  raw: string,
  refDate: Date
): FuneinViewerRoom[] {
  const out: FuneinViewerRoom[] = [];
  const seen = new Set<string>();
  try {
    const data = JSON.parse(raw) as unknown;
    const rows = Array.isArray(data)
      ? data
      : Array.isArray((data as { results?: unknown }).results)
        ? (data as { results: unknown[] }).results
        : Array.isArray((data as { items?: unknown }).items)
          ? (data as { items: unknown[] }).items
          : Array.isArray((data as { data?: unknown }).data)
            ? (data as { data: unknown[] }).data
            : [];
    for (const row of rows) {
      if (!row || typeof row !== "object") continue;
      const rec = row as Record<string, unknown>;
      const roomText = String(
        rec.binso ||
          rec.room ||
          rec.room_name ||
          rec.roomName ||
          rec.binso_name ||
          rec.location ||
          ""
      );
      const shortRoom = SHORT_ROOM_KEYS.find(
        (s) => roomText.includes(s) || roomText.replace(/\s+/g, "") === s.replace(/\s+/g, "")
      );
      if (!shortRoom) continue;
      const deceased = String(
        rec.deceased ||
          rec.deceased_name ||
          rec.deceasedName ||
          rec.name ||
          rec.goin ||
          ""
      );
      const startAt = parseFlexibleDateTime(
        String(rec.enter_at || rec.start_at || rec.ipsil || rec.입실 || ""),
        refDate
      );
      const encoffinAt = parseFlexibleDateTime(
        String(
          rec.encoffin_at || rec.ipgwan || rec.coffin_at || rec.입관 || ""
        ),
        refDate
      );
      const farewellAt = parseFlexibleDateTime(
        String(
          rec.farewell_at || rec.balin || rec.leave_at || rec.발인 || ""
        ),
        refDate
      );
      const blob = Object.values(rec).map(String).join(" ");
      const times = collectPastTimes(blob, refDate);
      pushPastRoom(
        out,
        seen,
        shortRoom,
        deceased || "고인",
        startAt || times[0] || null,
        encoffinAt || times[1] || times[0] || null,
        farewellAt || times[2] || times[1] || null
      );
    }
  } catch {
    /* not json */
  }
  return out;
}

/**
 * 지난상가: binso 행 + 입관/발인 분리 td (class=times 없음)
 */
function parsePastBinsoSplitDateRows(
  html: string,
  refDate: Date
): FuneinViewerRoom[] {
  const out: FuneinViewerRoom[] = [];
  const seen = new Set<string>();
  const rowRe =
    /<tr[^>]*>\s*<td class="binso">([\s\S]*?)<\/td>\s*<td class="pics">([\s\S]*?)<\/td>\s*<td class="funeral_family">([\s\S]*?)<\/td>\s*<td class="jangji">([\s\S]*?)<\/td>\s*<td[^>]*>([\s\S]*?)<\/td>\s*<td[^>]*>([\s\S]*?)<\/td>([\s\S]*?)<\/tr>/gi;
  let m: RegExpExecArray | null;
  while ((m = rowRe.exec(html))) {
    const [, binsoHtml, picsHtml, familyHtml, jangjiHtml, colA, colB, rest] = m;
    // times 한 칸 구조는 parseFuneinViewerHtml가 처리
    if (/class=["']times["']/i.test(colA) || /입실|입관|발인/.test(colA)) {
      continue;
    }
    const eText = stripTags(colA).trim();
    const fText = stripTags(colB).trim();
    const encoffinAt =
      parseFlexibleDateTime(eText, refDate) ||
      parseFuneinSlashDateTime(eText, refDate);
    const farewellAt =
      parseFlexibleDateTime(fText, refDate) ||
      parseFuneinSlashDateTime(fText, refDate);
    if (!encoffinAt || !farewellAt) continue;

    const shortMatch = binsoHtml.match(
      /class="relation"[^>]*>\s*([^<]+)\s*<\/span>/i
    );
    const shortRaw = stripTags(shortMatch?.[1] || binsoHtml)
      .replace(/\s+/g, " ")
      .trim();
    const shortRoom =
      SHORT_ROOM_KEYS.find(
        (k) =>
          shortRaw.includes(k) ||
          shortRaw.replace(/\s+/g, "") === k.replace(/\s+/g, "")
      ) || "";
    if (!shortRoom || !SHORT_TO_FULL[shortRoom]) continue;

    let deceased = cleanDeceasedName(
      stripTags(
        binsoHtml.replace(/<span class="relation">[\s\S]*?<\/span>/i, "")
      )
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean)[0] || ""
    );
    const shortCanon = canonicalShortRoom(shortRoom);
    deceased = cleanDeceasedName(
      deceased
        .replace(new RegExp(escapeRegExp(shortCanon), "i"), "")
        .replace(/^故\s*/u, "")
        .trim()
    );
    if (!deceased) continue;

    const { familyText, hostName } = parseFamilyHtml(familyHtml);
    const detailHref =
      rest.match(
        /href=["']([^"']+)["'][^>]*>\s*(?:상세(?:보기)?|보기)\s*</i
      )?.[1] ||
      rest.match(/href=["']([^"']*(?:funeral|room|detail|past)[^"']*)["']/i)?.[1];
    const detailUrl = detailHref
      ? detailHref.startsWith("http")
        ? detailHref
        : `${FUNEIN_ORIGIN}${detailHref.startsWith("/") ? "" : "/"}${detailHref}`
      : undefined;

    pushPastRoom(
      out,
      seen,
      shortRoom,
      deceased,
      inferStartAtFromEncoffin(encoffinAt),
      encoffinAt,
      farewellAt
    );
    const last = out[out.length - 1];
    if (last && detailUrl) {
      last.detailUrl = detailUrl;
      last.burialPlace = stripTags(jangjiHtml) || last.burialPlace;
      last.deceasedPhotoUrl =
        picsHtml.match(/<img[^>]+src=["']([^"']+)["']/i)?.[1]?.trim() ||
        last.deceasedPhotoUrl;
      last.familyText = familyText || last.familyText;
      last.hostName = hostName || last.hostName;
    }
  }
  return out;
}

/**
 * 지난상가 전용 표: 빈소/고인 | 사진 | 유가족 | 장지 | 입관 | 발인 | 상세보기
 * (입관·발인이 각각 별도 열 — 공개 뷰어의 times 한 칸과 다름)
 */
export function parsePastFuneralTableHtml(
  html: string,
  refDate: Date
): FuneinViewerRoom[] {
  const out: FuneinViewerRoom[] = [];
  const seen = new Set<string>();

  let roomIdx = 0;
  let deceasedIdx = -1;
  let encoffinIdx = -1;
  let farewellIdx = -1;
  let familyIdx = -1;
  let burialIdx = -1;
  let photoIdx = -1;

  const headerRow = html.match(
    /<tr[^>]*>\s*((?:<th[^>]*>[\s\S]*?<\/th>\s*){3,})<\/tr>/i
  );
  if (headerRow) {
    const headers = [
      ...headerRow[1].matchAll(/<th[^>]*>([\s\S]*?)<\/th>/gi),
    ].map((h) => stripTags(h[1]).replace(/\s+/g, ""));
    headers.forEach((h, i) => {
      // 실제 지난상가: 분향실 | 고인명 | 고인사진 | 상주 | 장지 | 입관일시 | 발인일시
      if (/사진/.test(h)) {
        photoIdx = i;
        return;
      }
      if (/분향실|빈소/.test(h)) {
        roomIdx = i;
        return;
      }
      // 고인명은 별도 열 — 빈소열로 쓰지 않는다
      if (/고인명/.test(h)) {
        deceasedIdx = i;
        return;
      }
      // 「빈소 / 고인명」처럼 한 칸에 합쳐진 경우만
      if (/빈소.*고인|고인.*빈소|^고인$/.test(h)) {
        roomIdx = i;
        return;
      }
      if (/유가족|상주/.test(h)) familyIdx = i;
      if (/장지/.test(h)) burialIdx = i;
      if (/입관/.test(h)) encoffinIdx = i;
      if (/발인/.test(h)) farewellIdx = i;
    });
    if (roomIdx === photoIdx || roomIdx === deceasedIdx) roomIdx = 0;
  }

  const rowRe = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
  let row: RegExpExecArray | null;
  while ((row = rowRe.exec(html))) {
    if (/<th[\s>]/i.test(row[1])) continue;
    const cells = [...row[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map(
      (c) => c[1]
    );
    if (cells.length < 4) continue;

    const roomHtml = cells[roomIdx] ?? cells[0] ?? "";
    const roomPlain = stripTags(roomHtml).replace(/\s+/g, " ").trim();
    const shortRoom = SHORT_ROOM_KEYS.find(
      (s) =>
        roomPlain.includes(s) ||
        roomPlain.replace(/\s+/g, "").includes(s.replace(/\s+/g, "")) ||
        roomHtml.includes(s) ||
        // 「101호실」 → 101호
        (s.endsWith("호") && roomPlain.replace(/\s+/g, "").includes(`${s.replace(/\s+/g, "")}실`))
    );
    if (!shortRoom) continue;
    const shortCanon = canonicalShortRoom(shortRoom);

    const relation = roomHtml.match(
      /class="relation"[^>]*>\s*([^<]+)\s*<\/span>/i
    );
    let deceased = "";
    if (deceasedIdx >= 0 && cells[deceasedIdx] != null) {
      deceased = cleanDeceasedName(
        stripTags(cells[deceasedIdx]).replace(/^故\s*/u, "").trim()
      );
    }
    if (!deceased) {
      deceased = cleanDeceasedName(
        stripTags(
          roomHtml.replace(/<span class="relation">[\s\S]*?<\/span>/i, "")
        )
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean)[0] || ""
      );
    }
    deceased = cleanDeceasedName(
      deceased
        .replace(new RegExp(escapeRegExp(shortCanon), "i"), "")
        .replace(new RegExp(escapeRegExp(shortRoom), "i"), "")
        .replace(/^故\s*/u, "")
        .trim()
    );
    if (!deceased && relation) {
      deceased = cleanDeceasedName(
        roomPlain
          .replace(stripTags(relation[1]), "")
          .replace(new RegExp(escapeRegExp(shortCanon), "i"), "")
          .replace(/^故\s*/u, "")
          .trim()
      );
    }
    if (!deceased) {
      deceased = cleanDeceasedName(
        roomPlain
          .replace(new RegExp(escapeRegExp(shortCanon), "i"), "")
          .replace(new RegExp(escapeRegExp(shortRoom), "i"), "")
          .replace(/^故\s*/u, "")
          .trim()
      );
    }
    if (!deceased) continue;

    let encoffinAt: Date | null = null;
    let farewellAt: Date | null = null;

    if (encoffinIdx >= 0 && farewellIdx >= 0 && cells[encoffinIdx] && cells[farewellIdx]) {
      const eText = stripTags(cells[encoffinIdx]).trim();
      const fText = stripTags(cells[farewellIdx]).trim();
      encoffinAt =
        parseFlexibleDateTime(eText, refDate) ||
        parseFuneinSlashDateTime(eText, refDate);
      farewellAt =
        parseFlexibleDateTime(fText, refDate) ||
        parseFuneinSlashDateTime(fText, refDate);
    }

    if (!encoffinAt || !farewellAt) {
      // 열 헤더를 못 읽은 경우: 뒤에서부터 날짜 칸 2개
      const cellDates = cells
        .map((c) => {
          const t = stripTags(c).replace(/\s+/g, " ").trim();
          return (
            parseFlexibleDateTime(t, refDate) ||
            parseFuneinSlashDateTime(t, refDate)
          );
        })
        .filter((d): d is Date => !!d);
      if (cellDates.length >= 2) {
        encoffinAt = encoffinAt || cellDates[cellDates.length - 2];
        farewellAt = farewellAt || cellDates[cellDates.length - 1];
      }
    }

    if (!encoffinAt || !farewellAt) continue;

    const familyHtml =
      familyIdx >= 0 ? cells[familyIdx] : cells[Math.min(2, cells.length - 1)];
    const burialHtml =
      burialIdx >= 0 ? cells[burialIdx] : cells[Math.min(3, cells.length - 1)];
    const photoHtml =
      photoIdx >= 0 ? cells[photoIdx] : cells[Math.min(1, cells.length - 1)];
    const { familyText, hostName } = parseFamilyHtml(familyHtml || "");
    const burialPlace = stripTags(burialHtml || "");
    const deceasedPhotoUrl =
      photoHtml?.match(/<img[^>]+src=["']([^"']+)["']/i)?.[1]?.trim() || "";

    // 상세보기 링크 (입실시간·입관시간·발인시간 폼)
    // 예: /ichos/manage2/past/funeral/123/ 또는 /ichos/manage2/room/6303/
    let detailUrl = "";
    const rowHtml = row[1];
    const detailCandidates = [
      rowHtml.match(
        /href=["']([^"']+)["'][^>]*>\s*(?:상세(?:보기)?|보기)\s*</i
      )?.[1],
      ...cells.map(
        (cell) =>
          cell.match(
            /href=["']([^"']*(?:funeral|room|detail|past|sangga|binso)[^"']*)["']/i
          )?.[1] ||
          cell.match(/href=["']([^"']+)["'][^>]*>\s*상세/i)?.[1] ||
          cell.match(/href=["']([^"']+)["']/i)?.[1]
      ),
    ];
    for (const href of detailCandidates) {
      if (!href || href.startsWith("#") || href.startsWith("javascript:")) {
        continue;
      }
      detailUrl = href.startsWith("http")
        ? href
        : `${FUNEIN_ORIGIN}${href.startsWith("/") ? "" : "/"}${href}`;
      break;
    }

    const startAt = inferStartAtFromEncoffin(encoffinAt);
    const funeinKey = `${shortCanon}|${deceased}|${kstDateKey(encoffinAt)}`;
    if (seen.has(funeinKey)) continue;
    seen.add(funeinKey);
    out.push({
      shortRoom: shortCanon,
      roomName: SHORT_TO_FULL[shortRoom] || SHORT_TO_FULL[shortCanon],
      deceasedName: deceased,
      hostName,
      familyText,
      burialPlace,
      deceasedPhotoUrl,
      startAt,
      encoffinAt,
      farewellAt,
      funeinKey,
      detailUrl: detailUrl || undefined,
    });
  }

  return out;
}

export type PastSidebarLink = {
  url: string;
  name: string;
  id?: string;
};

/**
 * 지난상가 상세 후보 URL.
 * 실제 형식: /past/funeral/?funeral_id=282254&year=2026&month=07
 */
export function pastFuneralDetailUrlCandidates(
  id: string,
  year: number,
  month: number
): string[] {
  const y = year;
  const m = month;
  const base = `${FUNEIN_ORIGIN}/ichos/manage2/past/funeral`;
  return [
    `${base}/?funeral_id=${id}&year=${y}&month=${m}`,
    `${base}/?year=${y}&month=${m}&funeral_id=${id}`,
    `${base}/${id}/?year=${y}&month=${m}`,
    `${base}/${id}/`,
    `${FUNEIN_ORIGIN}/ichos/manage2/room/${id}/`,
    `${base}/?year=${y}&month=${m}&id=${id}`,
    `${base}/?year=${y}&month=${m}&pk=${id}`,
    `${FUNEIN_ORIGIN}/ichos/manage2/sangga/${id}/`,
  ];
}

function isLikelyDeceasedName(nameRaw: string) {
  const name = cleanDeceasedName(nameRaw.replace(/^故\s*/u, ""));
  if (!name || name.length < 2 || name.length > 20) return "";
  if (!/[가-힣]{2,}/.test(name)) return "";
  if (
    /검색|년도|월선택|로그인|현황|뷰어|공지|화장|지방|상가삭제|답례|복원|인쇄|분향실|고인명|입실|입관|발인/.test(
      name
    )
  ) {
    return "";
  }
  return name;
}

/**
 * 지난상가 왼쪽 이름 목록 → 상세 후보(사람당 1건).
 * UI: 2026-11 (15) 아래 고인명 클릭 시 오른쪽에 입실·입관·발인 폼.
 */
export function parsePastFuneralSidebarLinks(
  html: string,
  year: number,
  month: number
): PastSidebarLink[] {
  const byKey = new Map<string, PastSidebarLink>();
  const remember = (nameRaw: string, href?: string, id?: string) => {
    const name = isLikelyDeceasedName(nameRaw);
    if (!name) return;
    const cleanId = id && /^\d{2,}$/.test(id) ? id : undefined;
    let url = "";
    if (cleanId) {
      url = pastFuneralDetailUrlCandidates(cleanId, year, month)[0];
    } else if (href) {
      // "?pk=1" 같은 상대쿼리는 지난상가 월 URL에 붙인다
      if (href.startsWith("?")) {
        url = `${pastFuneralUrl(year, month)}${href.replace(/^\?/, "&")}`;
      } else {
        url = absoluteFuneinUrl(href);
      }
    }
    if (!url) return;
    const key = cleanId ? `id:${cleanId}` : `name:${name}`;
    const prev = byKey.get(key);
    if (prev?.id && !cleanId) return;
    byKey.set(key, { url, name, id: cleanId || prev?.id });
  };

  // <a href=".../room/123/">손귀옥</a> · past/funeral · sangga
  const linkRe = /<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m: RegExpExecArray | null;
  while ((m = linkRe.exec(html))) {
    const href = m[1].trim();
    const text = stripTags(m[2]).replace(/\s+/g, " ").trim();
    if (!href || href.startsWith("#") || href.startsWith("javascript:")) {
      const idFromJs =
        href.match(/(?:id|pk|fid|funeral|sangga|room)[^\d]*(\d{3,})/i)?.[1] ||
        href.match(/(\d{4,})/)?.[1];
      if (idFromJs) remember(text, undefined, idFromJs);
      continue;
    }
    const path = href.toLowerCase();
    const idInPath =
      path.match(/[?&]funeral_id=(\d+)/)?.[1] ||
      path.match(/\/room\/(\d+)/)?.[1] ||
      path.match(/past\/funeral\/(\d+)/)?.[1] ||
      path.match(/[?&](?:id|pk|fid|sangga_id)=(\d+)/)?.[1] ||
      path.match(/\/sangga\/(\d+)/)?.[1];
    const looksPast =
      Boolean(idInPath) ||
      href.startsWith("?") ||
      /past\/funeral|past\/sangga|\/room\/|\/sangga\//i.test(path) ||
      (path.includes("past") && /funeral|sangga|detail/i.test(path));
    if (!looksPast) continue;
    remember(text, href, idInPath);
  }

  // <li data-id="123">손귀옥</li>
  const dataIdRe =
    /<(?:li|div|button|a|span)[^>]*data-(?:id|pk|fid|room(?:_id)?|funeral(?:_id)?|sangga(?:_id)?)=["'](\d+)["'][^>]*>([\s\S]*?)<\/(?:li|div|button|a|span)>/gi;
  while ((m = dataIdRe.exec(html))) {
    remember(stripTags(m[2]), undefined, m[1]);
  }

  // data-href + 이름
  const dataHrefRe =
    /data-(?:href|url|link)=["']([^"']+)["'][^>]*>?\s*([가-힣·]{2,12})/gi;
  while ((m = dataHrefRe.exec(html))) {
    const id =
      m[1].match(/\/room\/(\d+)/i)?.[1] ||
      m[1].match(/(\d{3,})/)?.[1];
    remember(m[2], m[1], id);
  }

  // <option value="123">손귀옥</option>
  const optRe = /<option[^>]*value=["'](\d+)["'][^>]*>([\s\S]*?)<\/option>/gi;
  while ((m = optRe.exec(html))) {
    remember(stripTags(m[2]), undefined, m[1]);
  }

  // JSON 조각
  const jsonRe =
    /"(?:id|pk|fid|funeral_id|sangga_id|room_id)"\s*:\s*(\d+)[\s\S]{0,240}?"(?:name|goin|deceased(?:_name|Name)?|title)"\s*:\s*"([^"]{2,20})"/gi;
  while ((m = jsonRe.exec(html))) {
    remember(m[2], undefined, m[1]);
  }
  const jsonRe2 =
    /"(?:name|goin|deceased(?:_name|Name)?)"\s*:\s*"([^"]{2,20})"[\s\S]{0,240}?"(?:id|pk|fid|funeral_id|room_id)"\s*:\s*(\d+)/gi;
  while ((m = jsonRe2.exec(html))) {
    remember(m[1], undefined, m[2]);
  }

  // /room/123/ 근처 한글 이름 (사이드바 SPA 잔여 HTML)
  const nearRoomRe =
    /\/room\/(\d+)\/?[^<]{0,200}?([가-힣·]{2,12})|([가-힣·]{2,12})[^<]{0,200}?\/room\/(\d+)\/?/gi;
  while ((m = nearRoomRe.exec(html))) {
    if (m[1] && m[2]) remember(m[2], undefined, m[1]);
    if (m[4] && m[3]) remember(m[3], undefined, m[4]);
  }

  // onclick="location.href='...?pk=123'" · open(123)
  const onclickHrefRe =
    /onclick=["'][^"']*(?:location(?:\.href)?\s*=\s*|window\.open\s*\(\s*)['"]([^'"]+)['"][^"']*["'][^>]*>([\s\S]*?)<\//gi;
  while ((m = onclickHrefRe.exec(html))) {
    const id =
      m[1].match(/[?&](?:id|pk|fid|funeral_id|sangga_id)=(\d+)/i)?.[1] ||
      m[1].match(/\/(?:room|funeral|sangga)\/(\d+)/i)?.[1];
    remember(stripTags(m[2]), m[1], id);
  }
  const onclickIdRe =
    /<(?:li|div|button|a|span)[^>]*onclick=["'][^"']*(?:open|select|load|detail|view)\s*\(\s*['"]?(\d{3,})[^>]*>([\s\S]*?)<\//gi;
  while ((m = onclickIdRe.exec(html))) {
    remember(stripTags(m[2]), undefined, m[1]);
  }

  return [...byKey.values()];
}

/** HTML에서 funeral_id(우선) · room id 수집 */
export function extractPastDetailIds(html: string): string[] {
  const funeralIds = new Set<string>();
  const otherIds = new Set<string>();
  for (const m of html.matchAll(/[?&]funeral_id=(\d{3,})/gi)) {
    funeralIds.add(m[1]);
  }
  for (const m of html.matchAll(
    /data-(?:funeral(?:_id)?|fid)=["'](\d{3,})["']/gi
  )) {
    funeralIds.add(m[1]);
  }
  for (const m of html.matchAll(
    /"(?:funeral_id|fid)"\s*:\s*(\d{3,})/gi
  )) {
    funeralIds.add(m[1]);
  }
  for (const m of html.matchAll(
    /\/(?:room|past\/funeral|sangga)\/(\d{3,})\//gi
  )) {
    otherIds.add(m[1]);
  }
  for (const m of html.matchAll(
    /data-(?:id|pk|room(?:_id)?)=["'](\d{3,})["']/gi
  )) {
    otherIds.add(m[1]);
  }
  for (const m of html.matchAll(
    /[?&](?:id|pk|sangga_id|room_id)=(\d{3,})/gi
  )) {
    otherIds.add(m[1]);
  }
  // funeral_id를 앞에 둬 상세 예산을 올바른 URL에 먼저 씀
  return [...funeralIds, ...[...otherIds].filter((id) => !funeralIds.has(id))];
}

/**
 * 빈소/지난상가 상세 폼(입실시간/입관시간/발인시간)에서 일정 추출.
 * 스크린샷: 201호 · 손귀옥 · 입실 2026-11-28 19:30 · 입관 11-29 13:00 · 발인 11-30 12:00
 */
export function parseManage2DetailForm(
  html: string,
  refDate: Date,
  hint?: { shortRoom?: string; deceasedName?: string }
): FuneinViewerRoom | null {
  const schedule = extractScheduleFromHtml(html, refDate);
  const plain = stripTags(html);

  const nameFromInput =
    html.match(
      /고인이름[\s\S]{0,200}?value=["']([^"']+)["']/i
    )?.[1] ||
    plain.match(/고인이름\s*([가-힣A-Za-z·]{2,20})/)?.[1] ||
    hint?.deceasedName ||
    "";
  const deceasedName = cleanDeceasedName(nameFromInput);
  if (!deceasedName) return null;

  const roomFromValue =
    html.match(
      /value=["'](무빈소\s*[123]|가족장|10[12]호|20[12]호)[^"']*["']/i
    )?.[1] ||
    html.match(
      /(?:빈소|분향실|호실)[\s\S]{0,120}?value=["']([^"']+)["']/i
    )?.[1] ||
    "";
  const roomText =
    roomFromValue ||
    plain.match(/^(무빈소\s*[123]|가족장|10[12]호|20[12]호)/m)?.[1] ||
    plain.match(/(무빈소\s*[123]|가족장|101호|102호|201호|202호)/)?.[1] ||
    hint?.shortRoom ||
    "";
  const shortRoom =
    SHORT_ROOM_KEYS.find(
      (s) =>
        roomText.replace(/\s+/g, "") === s.replace(/\s+/g, "") ||
        roomText.replace(/\s+/g, "").includes(s.replace(/\s+/g, "")) ||
        roomText.includes(s)
    ) || hint?.shortRoom;
  if (!shortRoom || !SHORT_TO_FULL[shortRoom]) return null;

  let encoffinAt = schedule.encoffinAt || null;
  let farewellAt = schedule.farewellAt || null;
  let startAt = schedule.startAt || null;

  // 폼 value 직접 보강
  if (!startAt) {
    startAt = extractInputDateTime(
      html,
      ["입실시간", "입실일시", "ipsil", "enter_at"],
      refDate
    );
  }
  if (!encoffinAt) {
    encoffinAt = extractInputDateTime(
      html,
      ["입관시간", "입관일시", "ipgwan", "encoffin"],
      refDate
    );
  }
  if (!farewellAt) {
    farewellAt = extractInputDateTime(
      html,
      ["발인시간", "발인일시", "balin", "farewell"],
      refDate
    );
  }

  if (!encoffinAt || !farewellAt) return null;
  if (!startAt || startAt.getTime() > encoffinAt.getTime()) {
    startAt = inferStartAtFromEncoffin(encoffinAt);
  }

  const burialPlace =
    html.match(/1차장지[\s\S]{0,200}?value=["']([^"']+)["']/i)?.[1]?.trim() ||
    plain.match(/1차장지\s*([^\n]{2,40})/)?.[1]?.trim() ||
    "";
  const photo =
    html.match(/고인사진[\s\S]{0,400}?<img[^>]+src=["']([^"']+)["']/i)?.[1] ||
    "";

  const shortCanon = canonicalShortRoom(shortRoom);
  return {
    shortRoom: shortCanon,
    roomName: SHORT_TO_FULL[shortRoom],
    deceasedName,
    hostName: "상주",
    familyText: "",
    burialPlace,
    deceasedPhotoUrl: photo,
    startAt,
    encoffinAt,
    farewellAt,
    funeinKey: `${shortCanon}|${deceasedName}|${kstDateKey(encoffinAt)}`,
  };
}

/**
 * 지난상가 HTML/JSON 파싱.
 * https://www.funein.com/ichos/manage2/past/funeral/?year=2026&month=11
 */
export function parsePastFuneralHtml(
  html: string,
  refDate: Date
): FuneinViewerRoom[] {
  const out: FuneinViewerRoom[] = [];
  const seen = new Set<string>();

  const absorb = (rooms: FuneinViewerRoom[]) => {
    for (const room of rooms) {
      if (seen.has(room.funeinKey)) continue;
      seen.add(room.funeinKey);
      out.push(room);
    }
  };

  // 1순위: 입관/발인 분리 열 (지난상가 실제 표)
  absorb(parsePastFuneralTableHtml(html, refDate));
  // binso + 입관/발인 분리 td
  absorb(parsePastBinsoSplitDateRows(html, refDate));

  // 공개 뷰어형(times 한 칸)도 시도
  absorb(parseFuneinViewerHtml(html, refDate));

  // JSON 본문 또는 script 안 JSON
  if (/^\s*[\[{]/.test(html.trim())) {
    absorb(parsePastJsonPayload(html, refDate));
  }
  for (const m of html.matchAll(
    /(?:var\s+\w+\s*=\s*|data-rows=["']|json["']\s*:\s*)(\[[\s\S]*?\])/gi
  )) {
    absorb(parsePastJsonPayload(m[1], refDate));
  }

  absorb(parseManage2BoardRooms(html, refDate));

  const plain = stripTags(html);
  for (const shortRoom of SHORT_ROOM_KEYS) {
    const shortRe = escapeRegExp(shortRoom);
    const labeledRe = new RegExp(
      `${shortRe}[^\\n]{0,120}?故?\\s*([가-힣A-Za-z·]{2,20})[\\s\\S]{0,600}?입실\\s*${PAST_DATETIME_TOKEN}[\\s\\S]{0,200}?입관\\s*${PAST_DATETIME_TOKEN}[\\s\\S]{0,200}?발인\\s*${PAST_DATETIME_TOKEN}`,
      "gi"
    );
    let m: RegExpExecArray | null;
    while ((m = labeledRe.exec(plain))) {
      pushPastRoom(
        out,
        seen,
        shortRoom,
        m[1],
        parseFlexibleDateTime(m[2], refDate),
        parseFlexibleDateTime(m[3], refDate),
        parseFlexibleDateTime(m[4], refDate)
      );
    }

    // 입관·발인만 있는 지난상가(입실 열 없음)
    const twoLabelRe = new RegExp(
      `${shortRe}[^\\n]{0,120}?故?\\s*([가-힣A-Za-z·]{2,20})[\\s\\S]{0,500}?입관\\s*${PAST_DATETIME_TOKEN}[\\s\\S]{0,200}?발인\\s*${PAST_DATETIME_TOKEN}`,
      "gi"
    );
    while ((m = twoLabelRe.exec(plain))) {
      const encoffinAt = parseFlexibleDateTime(m[2], refDate);
      const farewellAt = parseFlexibleDateTime(m[3], refDate);
      if (encoffinAt && farewellAt) {
        pushPastRoom(
          out,
          seen,
          shortRoom,
          m[1],
          inferStartAtFromEncoffin(encoffinAt),
          encoffinAt,
          farewellAt
        );
      }
    }

    // 라벨 없이 날짜/시각 2~3개
    const looseRe = new RegExp(
      `${shortRe}[^\\n]{0,120}?故?\\s*([가-힣A-Za-z·]{2,20})[^\\d]{0,100}${PAST_DATETIME_TOKEN}[^\\d]{0,60}${PAST_DATETIME_TOKEN}(?:[^\\d]{0,60}${PAST_DATETIME_TOKEN})?`,
      "gi"
    );
    while ((m = looseRe.exec(plain))) {
      const t1 = parseFlexibleDateTime(m[2], refDate);
      const t2 = parseFlexibleDateTime(m[3], refDate);
      const t3 = m[4] ? parseFlexibleDateTime(m[4], refDate) : null;
      if (t3) {
        pushPastRoom(out, seen, shortRoom, m[1], t1, t2, t3);
      } else if (t1 && t2) {
        pushPastRoom(
          out,
          seen,
          shortRoom,
          m[1],
          inferStartAtFromEncoffin(t1),
          t1,
          t2
        );
      }
    }
  }

  // 테이블 / 리스트 행
  const rowRe = /<(?:tr|li|div)[^>]*>([\s\S]*?)<\/(?:tr|li|div)>/gi;
  let row: RegExpExecArray | null;
  while ((row = rowRe.exec(html))) {
    const cellHtml = row[1];
    if (cellHtml.length > 8000) continue;
    const cells = [
      ...cellHtml.matchAll(/<(?:t[dh]|span|div|p|a)[^>]*>([\s\S]*?)<\/(?:t[dh]|span|div|p|a)>/gi),
    ].map((c) => stripTags(c[1]).replace(/\s+/g, " ").trim());
    const joined = (cells.length ? cells.join(" | ") : stripTags(cellHtml))
      .replace(/\s+/g, " ")
      .trim();
    if (joined.length < 6) continue;
    const shortRoom = SHORT_ROOM_KEYS.find(
      (s) => cells.some((c) => c.includes(s)) || joined.includes(s)
    );
    if (!shortRoom) continue;
    const name =
      joined.match(/故\s*([가-힣A-Za-z·]{2,20})/)?.[1] ||
      cells.find(
        (c) =>
          /[가-힣]{2,}/.test(c) &&
          !SHORT_ROOM_KEYS.some((s) => c.includes(s)) &&
          !/입실|입관|발인|빈소|고인|상주|장지|무빈소|가족장|년도|월|일|검색|조회/.test(
            c
          )
      ) ||
      "";
    const times = collectPastTimes(joined, refDate);
    if (times.length >= 3) {
      pushPastRoom(out, seen, shortRoom, name || "고인", times[0], times[1], times[2]);
    } else if (times.length === 2) {
      pushPastRoom(
        out,
        seen,
        shortRoom,
        name || "고인",
        inferStartAtFromEncoffin(times[0]),
        times[0],
        times[1]
      );
    }
  }

  return out;
}

/** 사람/id 하나당 상세 후보 URL을 순서대로 열어 입실·입관·발인 폼을 읽는다 */
async function fetchPastDetailRoom(
  cookie: string,
  refDate: Date,
  link: PastSidebarLink,
  year: number,
  month: number,
  triedUrls: Set<string>
): Promise<{ room: FuneinViewerRoom; url: string } | null> {
  const urls: string[] = [];
  const pushUrl = (u?: string) => {
    if (!u || triedUrls.has(u) || urls.includes(u)) return;
    urls.push(u);
  };
  pushUrl(link.url);
  if (link.id) {
    for (const u of pastFuneralDetailUrlCandidates(link.id, year, month)) {
      pushUrl(u);
    }
  }
  for (const url of urls) {
    triedUrls.add(url);
    const detailHtml = await fetchManage2Html(url, cookie);
    if (!detailHtml) continue;
    const detailed = parseManage2DetailForm(detailHtml, refDate, {
      deceasedName: link.name || undefined,
    });
    if (detailed) return { room: detailed, url };
  }
  return null;
}

/**
 * 지난상가(월별) → 왼쪽 이름 목록의 상세를 따라가 입실·입관·발인을 읽어
 * MongoDB(Room, status=closed)에 넣을 목록을 만든다.
 */
async function fetchPastRoomsFromManage2(
  now: Date,
  options?: { force?: boolean }
): Promise<{ rooms: FuneinViewerRoom[]; notes: string[] }> {
  const force = options?.force === true;
  const notes: string[] = [];
  if (
    !force &&
    lastPastSyncAt &&
    Date.now() - lastPastSyncAt < MIN_PAST_SYNC_INTERVAL_MS
  ) {
    return { rooms: [], notes: ["지난상가: 최근 동기화로 건너뜀"] };
  }
  if (!hasFuneinCredentials()) {
    return {
      rooms: [],
      notes: [
        "지난상가: FUNEIN_USERNAME/PASSWORD가 없어 가져오지 못했습니다.",
      ],
    };
  }
  const cookie = await loginFuneinSession();
  if (!cookie) {
    return { rooms: [], notes: ["지난상가: funein 로그인 실패"] };
  }

  const found: FuneinViewerRoom[] = [];
  const seen = new Set<string>();
  const triedUrls = new Set<string>();
  const triedIds = new Set<string>();
  let pagesOk = 0;
  let detailOk = 0;
  // 사람(건) 단위 예산 — URL 후보 여러 개는 한 건으로 친다
  let detailBudgetLeft = force ? 90 : 70;

  const absorb = (room: FuneinViewerRoom | null | undefined, detailUrl?: string) => {
    if (!room) return false;
    if (seen.has(room.funeinKey)) return false;
    seen.add(room.funeinKey);
    found.push(detailUrl ? { ...room, detailUrl } : room);
    return true;
  };

  // URL: https://www.funein.com/ichos/manage2/past/funeral/?year=2026&month=11
  // 항상 2026-07~11 포함 (+ 최근 개월)
  const months = pastSyncYearMonths(now, force ? 12 : 6);
  const expectedByMonth: Record<string, number> = {
    "2026-07": 5,
    "2026-08": 14,
    "2026-09": 15,
    "2026-10": 19,
    "2026-11": 15,
    // 12월~는 월 페이지 건수로 확인 (기대치 고정 없음)
  };

  for (const { year, month } of months) {
    const url = pastFuneralUrl(year, month);
    const refDate = refDateForMonth(year, month);
    const key = `${year}-${pad2(month)}`;
    let monthFound = 0;
    let monthHtml = "";

    const monthSources = [
      url,
      `${FUNEIN_ORIGIN}/ichos/manage2/past/funeral/json/?year=${year}&month=${month}`,
      `${FUNEIN_ORIGIN}/ichos/manage2/past/funeral/list/?year=${year}&month=${month}`,
      `${url}${url.includes("?") ? "&" : "?"}format=json`,
    ];

    for (const source of monthSources) {
      const html = await fetchManage2Html(source, cookie);
      if (!html) continue;
      if (!monthHtml) {
        monthHtml = html;
        pagesOk += 1;
      }
      // JSON/list 응답도 표·폼 파서로 흡수
      for (const room of parsePastFuneralHtml(html, refDate)) {
        if (absorb(room, room.detailUrl)) monthFound += 1;
      }
      if (absorb(parseManage2DetailForm(html, refDate), source)) {
        monthFound += 1;
        detailOk += 1;
      }
    }

    if (!monthHtml) {
      notes.push(`${key}: 페이지 읽기 실패`);
      continue;
    }

    // 1) 월 페이지에 이미 열린 상세폼
    if (absorb(parseManage2DetailForm(monthHtml, refDate), url)) {
      monthFound += 1;
      detailOk += 1;
    }

    // 2) 사이드바 이름(+id) → /room/{id}/ 등 상세 폼
    const links = parsePastFuneralSidebarLinks(monthHtml, year, month);
    for (const link of links) {
      if (detailBudgetLeft <= 0) break;
      if (link.id && triedIds.has(link.id)) continue;
      if (link.id) triedIds.add(link.id);
      detailBudgetLeft -= 1;
      const got = await fetchPastDetailRoom(
        cookie,
        refDate,
        link,
        year,
        month,
        triedUrls
      );
      if (got && absorb(got.room, got.url)) {
        monthFound += 1;
        detailOk += 1;
      }
    }

    // 3) HTML에 남은 room/funeral id만으로 상세 시도
    const looseIds = extractPastDetailIds(monthHtml);
    for (const id of looseIds) {
      if (detailBudgetLeft <= 0) break;
      if (triedIds.has(id)) continue;
      triedIds.add(id);
      detailBudgetLeft -= 1;
      const got = await fetchPastDetailRoom(
        cookie,
        refDate,
        { url: pastFuneralDetailUrlCandidates(id, year, month)[0], name: "", id },
        year,
        month,
        triedUrls
      );
      if (got && absorb(got.room, got.url)) {
        monthFound += 1;
        detailOk += 1;
      }
    }

    // 4) 표/뷰어 폴백 + 상세 URL 보강
    if (
      monthFound === 0 ||
      (expectedByMonth[key] && monthFound < expectedByMonth[key])
    ) {
      for (const room of parsePastFuneralHtml(monthHtml, refDate)) {
        if (!absorb(room, room.detailUrl)) continue;
        monthFound += 1;
        if (
          room.detailUrl &&
          detailBudgetLeft > 0 &&
          !triedUrls.has(room.detailUrl)
        ) {
          detailBudgetLeft -= 1;
          const got = await fetchPastDetailRoom(
            cookie,
            room.encoffinAt,
            {
              url: room.detailUrl,
              name: room.deceasedName,
              id: room.detailUrl.match(/\/(\d{3,})\//)?.[1],
            },
            year,
            month,
            triedUrls
          );
          if (got) {
            const idx = found.findIndex((r) => r.funeinKey === room.funeinKey);
            if (idx >= 0) {
              found[idx] = { ...found[idx], ...got.room, detailUrl: got.url };
              detailOk += 1;
            }
          }
        }
      }
    }

    const expected = expectedByMonth[key];
    const idHint = looseIds.length ? `, ids=${looseIds.length}` : "";
    if (monthFound === 0) {
      notes.push(
        `${key}: 0건 (links=${links.length}${idHint}, html=${monthHtml.length}B, login=${looksLikeLoginPage(monthHtml)}${expected != null ? `, 기대 ${expected}` : ""})`
      );
    } else if (expected != null && monthFound !== expected) {
      notes.push(
        `${key}: ${monthFound}건 (기대 ${expected}, links=${links.length}${idHint})`
      );
    } else {
      notes.push(`${key}: ${monthFound}건 (links=${links.length}${idHint})`);
    }
  }

  if (detailOk) notes.push(`상세폼 입실·입관·발인: ${detailOk}건`);

  const unique = new Map<string, FuneinViewerRoom>();
  for (const room of found) {
    if (!room) continue;
    unique.set(room.funeinKey, room);
  }
  const rooms = [...unique.values()];

  if (pagesOk === 0) {
    notes.push(
      "지난상가 페이지를 읽지 못했습니다. 로그인·권한·URL을 확인하세요."
    );
  } else if (rooms.length === 0) {
    notes.push(
      "지난상가 목록·상세폼을 파싱하지 못했습니다. 사이드바 링크 구조를 확인하세요."
    );
  }

  lastPastSyncAt = Date.now();
  return { rooms, notes };
}

/** 기존 수동백업 등 funeinKey 없는 건도 같은 고인·빈소로 매칭 */
async function findExistingRoomForSync(item: {
  funeinKey: string;
  roomName: string;
  deceasedName: string;
  startAt: Date;
  farewellAt: Date;
}) {
  if (item.funeinKey) {
    const byKey = await Room.findOne({ funeinKey: item.funeinKey });
    if (byKey) return byKey;
  }
  // 같은 빈소·고인 + 발인일(±2일) 이내면 기존 건으로 본다 (이중 백업 방지)
  const windowMs = 2 * 24 * 60 * 60 * 1000;
  const farewell = item.farewellAt.getTime();
  const candidates = await Room.find({
    roomName: item.roomName,
    deceasedName: item.deceasedName,
  }).lean();
  const hit = candidates.find((doc) => {
    const end = new Date(
      (doc.farewellAt as Date) || (doc.endAt as Date) || 0
    ).getTime();
    if (!end) return false;
    return Math.abs(end - farewell) <= windowMs;
  });
  if (!hit) return null;
  return Room.findById(hit._id);
}

/** 지난상가 목록을 MongoDB closed 로 저장 */
async function persistPastRooms(
  past: FuneinViewerRoom[],
  result: FuneinSyncResult
) {
  for (const item of past) {
    const existing = await findExistingRoomForSync(item);
    if (existing) {
      // 이미 있으면 신규 생성하지 않고 빈 필드만 보강
      existing.startAt = item.startAt || existing.startAt;
      existing.encoffinAt = item.encoffinAt || existing.encoffinAt;
      existing.endAt = item.farewellAt || existing.endAt;
      existing.farewellAt = item.farewellAt || existing.farewellAt;
      existing.status = "closed";
      existing.burialPlace = item.burialPlace || existing.burialPlace || "";
      existing.deceasedPhotoUrl =
        item.deceasedPhotoUrl || existing.deceasedPhotoUrl || "";
      if (item.hostName && item.hostName !== "상주") {
        existing.hostName = item.hostName;
      }
      if (item.familyText) {
        existing.familyText = existing.familyText || item.familyText;
      }
      if (item.funeinKey && !existing.funeinKey) {
        existing.funeinKey = item.funeinKey;
        existing.source = "funein";
      }
      await existing.save();
      result.updated += 1;
      continue;
    }
    const credentials = generateGuestCredentials(item.roomName);
    await Room.create({
      roomName: item.roomName,
      roomCode: item.roomName,
      deceasedName: item.deceasedName,
      hostName: item.hostName || "상주",
      burialPlace: item.burialPlace || "",
      deceasedPhotoUrl: item.deceasedPhotoUrl || "",
      familyText: item.familyText || "",
      startAt: item.startAt,
      encoffinAt: item.encoffinAt,
      endAt: item.farewellAt,
      farewellAt: item.farewellAt,
      status: "closed",
      source: "funein",
      funeinKey: item.funeinKey,
      guestUsername: credentials.username,
      guestPasswordHash: await hashPassword(credentials.password),
      guestPasswordPlain: credentials.password,
      allowPublicMemorial: false,
      publicNote: "",
    });
    result.created += 1;
    result.pastCreated = (result.pastCreated || 0) + 1;
  }
}

/** 지난상가만 수집·저장 (현황판과 분리 — 타임아웃 방지) */
export async function syncPastRoomsFromFunein(options?: {
  force?: boolean;
}): Promise<FuneinSyncResult> {
  const force = options?.force === true;
  const result: FuneinSyncResult = {
    ok: true,
    authUsed: hasFuneinCredentials(),
    fetched: 0,
    created: 0,
    updated: 0,
    closed: 0,
    pastFetched: 0,
    pastCreated: 0,
    pastNotes: [],
    errors: [],
  };
  if (!hasFuneinCredentials()) {
    result.ok = false;
    result.errors.push(
      "지난상가: FUNEIN_USERNAME/PASSWORD가 없어 가져오지 못했습니다."
    );
    return result;
  }
  try {
    await connectDB();
    const { rooms: past, notes } = await fetchPastRoomsFromManage2(new Date(), {
      force,
    });
    result.pastFetched = past.length;
    result.fetched = past.length;
    result.pastNotes = notes;
    for (const note of notes) console.info("[funein-past]", note);
    if (past.length === 0) {
      const hard = notes.filter((n) => /실패|없어|못 읽|파싱하지/.test(n));
      for (const note of hard) result.errors.push(note);
      if (hard.length) result.ok = false;
    } else {
      await persistPastRooms(past, result);
    }
    return result;
  } catch (err) {
    result.ok = false;
    result.errors.push(
      `지난상가: ${err instanceof Error ? err.message : "가져오기 실패"}`
    );
    return result;
  }
}

/** 공개/관리 화면 진입 시 호출. 짧은 간격이면 스킵. 지난상가는 includePast 또는 별도 syncPastRoomsFromFunein. */
export async function syncRoomsFromFunein(options?: {
  force?: boolean;
  /** true면 이 요청 안에서 지난상가도 수집 (기본 false — 타임아웃 방지) */
  includePast?: boolean;
}): Promise<FuneinSyncResult> {
  const force = options?.force === true;
  const includePast = options?.includePast === true;
  const now = Date.now();
  if (!force && now - lastSyncAt < MIN_SYNC_INTERVAL_MS) {
    return {
      ok: true,
      skipped: true,
      reason: "recently-synced",
      authUsed: hasFuneinCredentials(),
      fetched: 0,
      created: 0,
      updated: 0,
      closed: 0,
      errors: [],
    };
  }
  if (syncing) return syncing;

  syncing = (async () => {
    const result: FuneinSyncResult = {
      ok: true,
      authUsed: false,
      fetched: 0,
      created: 0,
      updated: 0,
      closed: 0,
      errors: [],
    };
    try {
      const syncNow = new Date();
      // 현황판(manage2)을 정본으로 폴링. 실패·비어 있으면 공개 뷰어로 보조.
      let items: FuneinViewerRoom[] = [];
      let authUsed = false;
      if (hasFuneinCredentials()) {
        const board = await fetchManage2BoardRooms(syncNow);
        items = board.rooms;
        authUsed = board.authUsed;
      }
      if (items.length === 0) {
        const viewer = await fetchFuneinViewerRooms(syncNow);
        items = viewer.rooms;
        authUsed = authUsed || viewer.authUsed;
      }
      result.authUsed = authUsed;
      result.fetched = items.length;
      if (items.length === 0) {
        result.errors.push(
          "funein 현황판/뷰어에서 빈소 일정을 찾지 못했습니다. 계정·URL·HTML 구조 변경 여부를 확인하세요."
        );
      }
      await connectDB();

      const keys = items.map((item) => item.funeinKey);
      for (const item of items) {
        try {
          const status = deriveRoomStatus(item.startAt, item.farewellAt);
          let existing = await findExistingRoomForSync(item);
          // 키가 바뀌었거나 예전에 입관=입실로 저장된 진행 건 → 같은 빈소 활성 일정에 입실 보정
          if (!existing) {
            existing = await Room.findOne({
              source: "funein",
              roomName: item.roomName,
              status: { $ne: "closed" },
              deceasedName: item.deceasedName,
            });
          }
          if (!existing) {
            existing = await Room.findOne({
              source: "funein",
              roomName: item.roomName,
              status: { $ne: "closed" },
            });
          }
          // 현황판에 보이는 일정은 입실·입관·발인을 현황판 기준으로 항상 맞춤
          if (existing) {
            existing.roomName = item.roomName;
            existing.roomCode = item.roomName;
            existing.deceasedName = item.deceasedName;
            existing.hostName = item.hostName || existing.hostName;
            existing.burialPlace = item.burialPlace || existing.burialPlace;
            existing.deceasedPhotoUrl =
              item.deceasedPhotoUrl || existing.deceasedPhotoUrl;
            existing.familyText = item.familyText || existing.familyText;
            existing.startAt = item.startAt;
            existing.encoffinAt = item.encoffinAt;
            existing.endAt = item.farewellAt;
            existing.farewellAt = item.farewellAt;
            existing.status = status;
            existing.source = "funein";
            existing.funeinKey = item.funeinKey;
            await existing.save();
            result.updated += 1;
            continue;
          }

          const credentials = generateGuestCredentials(item.roomName);
          await Room.create({
            roomName: item.roomName,
            roomCode: item.roomName,
            deceasedName: item.deceasedName,
            hostName: item.hostName,
            burialPlace: item.burialPlace,
            deceasedPhotoUrl: item.deceasedPhotoUrl,
            familyText: item.familyText,
            startAt: item.startAt,
            encoffinAt: item.encoffinAt,
            endAt: item.farewellAt,
            farewellAt: item.farewellAt,
            status,
            source: "funein",
            funeinKey: item.funeinKey,
            guestUsername: credentials.username,
            guestPasswordHash: await hashPassword(credentials.password),
            guestPasswordPlain: credentials.password,
            allowPublicMemorial: false,
            publicNote: "",
          });
          result.created += 1;
        } catch (err) {
          result.errors.push(
            `${item.shortRoom} ${item.deceasedName}: ${
              err instanceof Error ? err.message : "저장 실패"
            }`
          );
        }
      }

      // 현황판에서 빠진 일정은 종료만 표시. 입실·입관·발인 시각은 달력용으로 유지.
      const stale = await Room.find({
        source: "funein",
        funeinKey: { $nin: keys },
        status: { $ne: "closed" },
      });
      for (const room of stale) {
        room.status = "closed";
        await room.save();
        result.closed += 1;
      }

      // 예전에 발인이 입실보다 앞당겨진 기록 복구
      const broken = await Room.find({
        source: "funein",
        status: "closed",
      })
        .sort({ updatedAt: -1 })
        .limit(500);
      for (const room of broken) {
        const start = room.startAt as Date | undefined;
        const encoffin = (room.encoffinAt || room.startAt) as Date | undefined;
        const farewell = (room.farewellAt || room.endAt) as Date | undefined;
        if (!start || !farewell || Number.isNaN(start.getTime())) continue;
        if (farewell.getTime() >= start.getTime()) continue;
        const base =
          encoffin && !Number.isNaN(encoffin.getTime()) ? encoffin : start;
        const fixed = new Date(
          Math.max(base.getTime(), start.getTime()) + 12 * 60 * 60 * 1000
        );
        room.farewellAt = fixed;
        room.endAt = fixed;
        await room.save();
      }

      // 지난상가는 기본 생략(별도 /api/rooms/funein-past-sync). includePast 시만 이어서 수행.
      result.pastFetched = 0;
      result.pastCreated = 0;
      result.pastNotes = [];
      if (includePast && hasFuneinCredentials()) {
        try {
          const { rooms: past, notes } = await fetchPastRoomsFromManage2(
            syncNow,
            { force }
          );
          result.pastFetched = past.length;
          result.pastNotes = notes;
          for (const note of notes) {
            console.info("[funein-past]", note);
          }
          if (past.length === 0) {
            const hard = notes.filter((n) =>
              /실패|없어|못 읽|파싱하지/.test(n)
            );
            for (const note of hard) result.errors.push(note);
          } else {
            await persistPastRooms(past, result);
          }
        } catch (err) {
          result.errors.push(
            `지난상가: ${err instanceof Error ? err.message : "가져오기 실패"}`
          );
        }
      }

      lastSyncAt = Date.now();
      if (result.errors.length) result.ok = false;
      return result;
    } catch (err) {
      result.ok = false;
      result.errors.push(err instanceof Error ? err.message : "동기화 실패");
      return result;
    } finally {
      syncing = null;
    }
  })();

  return syncing;
}
