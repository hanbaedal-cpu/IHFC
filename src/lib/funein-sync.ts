import { connectDB } from "@/lib/mongodb";
import { Room } from "@/models/Room";
import { deriveRoomStatus, ROOM_OPTIONS } from "@/lib/rooms";
import { kstDateKey, parseKstDatetimeLocal, todayKstKey } from "@/lib/time";
import { hashPassword } from "@/lib/auth";
import { generateGuestCredentials } from "@/lib/utils";

/** funein 공개 빈소현황 뷰어 (로그인 불필요) */
export const FUNEIN_VIEWER_URL =
  process.env.FUNEIN_VIEWER_URL?.trim() ||
  "https://www.funein.com/ichos/manage/viewer/inner/";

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

export type FuneinSyncResult = {
  ok: boolean;
  skipped?: boolean;
  reason?: string;
  fetched: number;
  created: number;
  updated: number;
  closed: number;
  errors: string[];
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

    const timeTexts = stripTags(timesHtml)
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    const startAt = parseFuneinSlashDateTime(timeTexts[0] || "", now);
    const farewellAt = parseFuneinSlashDateTime(
      timeTexts[1] || timeTexts[0] || "",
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

export async function fetchFuneinViewerRooms(
  now = new Date()
): Promise<FuneinViewerRoom[]> {
  const res = await fetch(FUNEIN_VIEWER_URL, {
    cache: "no-store",
    headers: {
      "User-Agent":
        "IHFC-StatusSync/1.0 (+https://ichfuneral.com; funeral-status)",
      Accept: "text/html,application/xhtml+xml",
    },
  });
  if (!res.ok) {
    throw new Error(`funein 뷰어 응답 오류 (${res.status})`);
  }
  const html = await res.text();
  return parseFuneinViewerHtml(html, now);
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
      fetched: 0,
      created: 0,
      updated: 0,
      closed: 0,
      errors: [],
    };
    try {
      const items = await fetchFuneinViewerRooms(new Date());
      result.fetched = items.length;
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
