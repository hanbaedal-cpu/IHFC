import { connectDB } from "@/lib/mongodb";
import { Room } from "@/models/Room";
import { deriveRoomStatus, ROOM_OPTIONS } from "@/lib/rooms";
import { kstDateKey, parseKstDatetimeLocal, todayKstKey } from "@/lib/time";
import { hashPassword } from "@/lib/auth";
import { generateGuestCredentials } from "@/lib/utils";

/** funein 공개 빈소현황 뷰어 (기본). 계정 있으면 로그인 세션으로 같은 URL을 읽음 */
export const FUNEIN_VIEWER_URL =
  process.env.FUNEIN_VIEWER_URL?.trim() ||
  "https://www.funein.com/ichos/manage/viewer/inner/";

const FUNEIN_ORIGIN = "https://www.funein.com";
const FUNEIN_LOGIN_URL = `${FUNEIN_ORIGIN}/login/?next=/ichos/manage/viewer/inner/`;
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
  errors: string[];
};

/** 뷰어의 "101호" → 우리 ROOM_OPTIONS 이름 */
const SHORT_TO_FULL: Record<string, (typeof ROOM_OPTIONS)[number]> = {
  "101호": "101호(특실)",
  "102호": "102호(일반실)",
  "201호": "201호(VIP)",
  "202호": "202호(특실)",
};

export type FuneinViewerRoom = {
  shortRoom: string;
  roomName: (typeof ROOM_OPTIONS)[number];
  deceasedName: string;
  hostName: string;
  familyText: string;
  burialPlace: string;
  deceasedPhotoUrl: string;
  startAt: Date;
  farewellAt: Date;
  funeinKey: string;
};

const MIN_SYNC_INTERVAL_MS = 2 * 60 * 1000;
let lastSyncAt = 0;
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

/** "12/07 13:00" → KST Date */
export function parseFuneinSlashDateTime(
  value: string,
  now = new Date()
): Date | null {
  const m = value
    .trim()
    .match(/^(\d{1,2})\/(\d{1,2})\s+(\d{1,2}):(\d{2})$/);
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
    const shortRoom = stripTags(shortMatch?.[1] || "").replace(/\s+/g, "");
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

    // br이 공백으로 붙어 한 줄이 되어도 시각 두 개를 뽑는다.
    const timeMatches = [
      ...timesHtml.matchAll(/(\d{1,2})\/(\d{1,2})\s+(\d{1,2}):(\d{2})/g),
    ].map((m) => m[0]);
    const startAt = parseFuneinSlashDateTime(timeMatches[0] || "", now);
    const farewellAt = parseFuneinSlashDateTime(
      timeMatches[1] || timeMatches[0] || "",
      now
    );
    if (!startAt || !farewellAt) continue;
    if (farewellAt <= startAt) continue;

    const funeinKey = `${shortRoom}|${deceasedName}|${kstDateKey(startAt)}`;

    rows.push({
      shortRoom,
      roomName,
      deceasedName,
      hostName,
      familyText,
      burialPlace,
      deceasedPhotoUrl,
      startAt,
      farewellAt,
      funeinKey,
    });
  }

  return rows;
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

function hasFuneinCredentials() {
  return Boolean(
    process.env.FUNEIN_USERNAME?.trim() && process.env.FUNEIN_PASSWORD?.trim()
  );
}

/** Django 로그인 후 세션 쿠키 문자열. 계정 없으면 빈 문자열. */
async function loginFuneinSession(): Promise<string> {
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
    },
  });
  mergeSetCookie(jar, loginPage);
  const loginHtml = await loginPage.text();
  const csrf =
    loginHtml.match(/name="csrfmiddlewaretoken"\s+value="([^"]+)"/i)?.[1] ||
    loginHtml.match(/value="([^"]+)"\s+name="csrfmiddlewaretoken"/i)?.[1];
  if (!csrf) {
    throw new Error("funein 로그인 CSRF 토큰을 찾지 못했습니다.");
  }
  const fingerprint =
    loginHtml.match(/name="fingerprint"[^>]*value="([^"]+)"/i)?.[1] ||
    loginHtml.match(/id="fingerprint"[^>]*value="([^"]+)"/i)?.[1] ||
    crypto.randomUUID();

  const body = new URLSearchParams({
    csrfmiddlewaretoken: csrf,
    username,
    password,
    fingerprint,
  });

  const post = await fetch(FUNEIN_LOGIN_URL, {
    method: "POST",
    cache: "no-store",
    redirect: "manual",
    headers: {
      "User-Agent": FUNEIN_UA,
      Accept: "text/html,application/xhtml+xml",
      "Content-Type": "application/x-www-form-urlencoded",
      Origin: FUNEIN_ORIGIN,
      Referer: FUNEIN_LOGIN_URL,
      Cookie: cookieHeader(jar),
    },
    body,
  });
  mergeSetCookie(jar, post);

  // 로그인 성공 시 보통 302. 실패 시 200으로 로그인 폼이 다시 옴.
  if (post.status === 200) {
    const failedHtml = await post.text();
    if (/name="password"|로그인|Login/i.test(failedHtml) && !/binso/i.test(failedHtml)) {
      throw new Error("funein 로그인에 실패했습니다. 아이디/비밀번호를 확인하세요.");
    }
  } else if (post.status >= 400) {
    throw new Error(`funein 로그인 응답 오류 (${post.status})`);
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
  const rooms = parseFuneinViewerHtml(html, now);
  return { rooms, authUsed };
}

/** 공개/관리 화면 진입 시 호출. 짧은 간격이면 스킵. */
export async function syncRoomsFromFunein(options?: {
  force?: boolean;
}): Promise<FuneinSyncResult> {
  const force = options?.force === true;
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
      const { rooms: items, authUsed } = await fetchFuneinViewerRooms(new Date());
      result.authUsed = authUsed;
      result.fetched = items.length;
      if (items.length === 0) {
        result.errors.push(
          "funein 뷰어에서 빈소 행을 찾지 못했습니다. 계정·URL·HTML 구조 변경 여부를 확인하세요."
        );
      }
      await connectDB();

      const keys = items.map((item) => item.funeinKey);
      for (const item of items) {
        try {
          const status = deriveRoomStatus(item.startAt, item.farewellAt);
          const existing = await Room.findOne({ funeinKey: item.funeinKey });
          if (existing) {
            existing.roomName = item.roomName;
            existing.roomCode = item.roomName;
            existing.deceasedName = item.deceasedName;
            existing.hostName = item.hostName;
            existing.burialPlace = item.burialPlace;
            existing.deceasedPhotoUrl = item.deceasedPhotoUrl;
            existing.familyText = item.familyText;
            existing.startAt = item.startAt;
            existing.endAt = item.farewellAt;
            existing.farewellAt = item.farewellAt;
            existing.status = status;
            existing.source = "funein";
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

      const stale = await Room.find({
        source: "funein",
        funeinKey: { $nin: keys },
        endAt: { $gt: new Date() },
      });
      const closeAt = new Date();
      for (const room of stale) {
        room.endAt = closeAt;
        room.farewellAt = closeAt;
        room.status = "closed";
        await room.save();
        result.closed += 1;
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
