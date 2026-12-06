import { connectDB } from "@/lib/mongodb";
import { Settlement } from "@/models/Settlement";
import { Room } from "@/models/Room";
import { ROOM_OPTIONS } from "@/lib/rooms";
import { kstDateKey, kstYearMonth } from "@/lib/time";
import {
  hasFuneinCredentials,
  loginFuneinSession,
} from "@/lib/funein-sync";

const FUNEIN_ORIGIN = "https://www.funein.com";
const FUNEIN_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
const SETTLEMENT_LIST_API =
  `${FUNEIN_ORIGIN}/ichos/j/a/product/funeral/inout/list/get/api/`;

const SHORT_TO_FULL: Record<string, (typeof ROOM_OPTIONS)[number]> = {
  "101호": "101호(특실)",
  "102호": "102호(일반실)",
  "201호": "201호(VIP)",
  "202호": "202호(특실)",
  무빈소1: "무빈소1",
  무빈소2: "무빈소2",
  무빈소3: "무빈소3",
  가족장: "가족장",
};

type FuneinSettlementItem = {
  id: number | string;
  funeral_name?: string;
  room_name?: string;
  leave_at?: string | null;
  additional_etc1?: string | null;
  cate_sum_1?: number | null;
  cate_sum_2?: number | null;
  cate_sum_3?: number | null;
  total_sum?: number | null;
  discount?: number | null;
  binso_discount_payment?: number | null;
  card?: number | null;
  cash?: number | null;
};

function num(v: unknown) {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
}

function mapRoomName(roomShort: string) {
  const cleaned = roomShort.replace(/\s+/g, "");
  return SHORT_TO_FULL[cleaned] || SHORT_TO_FULL[roomShort] || cleaned || roomShort;
}

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

/** 발인 기준 yearMonth (KST) */
function yearMonthOf(date: Date) {
  const { year, month } = kstYearMonth(date);
  return `${year}-${pad2(month)}`;
}

function monthRange(year: number, month: number) {
  const start = `${year}-${pad2(month)}-01`;
  const next =
    month === 12
      ? `${year + 1}-01-01`
      : `${year}-${pad2(month + 1)}-01`;
  return { start, end: next };
}

async function fetchSettlementMonth(
  cookie: string,
  year: number,
  month: number
): Promise<FuneinSettlementItem[]> {
  const { start, end } = monthRange(year, month);
  const url = new URL(SETTLEMENT_LIST_API);
  url.searchParams.set("search_start_date", start);
  url.searchParams.set("search_end_date", end);
  url.searchParams.set("search_funeral_name", "");

  const res = await fetch(url.toString(), {
    method: "GET",
    cache: "no-store",
    headers: {
      "User-Agent": FUNEIN_UA,
      Accept: "application/json",
      "X-Requested-With": "XMLHttpRequest",
      Cookie: cookie,
      Referer: `${FUNEIN_ORIGIN}/ichos/j/a/inoutf/`,
    },
  });
  if (!res.ok) {
    throw new Error(`funein 정산 API 오류 (${res.status})`);
  }
  const data = await res.json();
  if (!Array.isArray(data)) {
    throw new Error("funein 정산 API 응답 형식이 올바르지 않습니다.");
  }
  return data as FuneinSettlementItem[];
}

/**
 * funein 상가별 정산 upsert.
 * - funeinFuneralId 기준 갱신 (unique)
 * - id가 없어도 같은 고인+호실+발인일 건이 있으면 신규 생성하지 않고 갱신
 */
export async function upsertFuneinSettlementItems(
  items: FuneinSettlementItem[]
) {
  await connectDB();
  // unique 인덱스 보장 (없으면 생성)
  try {
    await Settlement.syncIndexes();
  } catch {
    // 기존 중복 데이터가 있으면 syncIndexes가 실패할 수 있음 → 아래 로직으로 정리
  }

  let created = 0;
  let updated = 0;
  let skipped = 0;
  const seen = new Set<string>();

  for (const item of items) {
    const funeralId = String(item.id ?? "").trim();
    if (!funeralId || seen.has(funeralId)) {
      skipped++;
      continue;
    }
    seen.add(funeralId);

    const leaveRaw = item.leave_at;
    if (!leaveRaw) {
      skipped++;
      continue;
    }
    const farewellAt = new Date(leaveRaw);
    if (Number.isNaN(farewellAt.getTime())) {
      skipped++;
      continue;
    }

    const deceasedName = String(item.funeral_name || "").trim();
    const roomShort = String(item.room_name || "").trim() || "미지정";
    if (!deceasedName) {
      skipped++;
      continue;
    }

    const hallAmount = num(item.cate_sum_1);
    const restaurantAmount = num(item.cate_sum_2);
    const storeAmount = num(item.cate_sum_3);
    const subtotal = num(item.total_sum);
    const discount = num(item.discount) + num(item.binso_discount_payment);
    const totalAmount = Math.max(0, subtotal - discount);
    const roomName = mapRoomName(roomShort);
    const ym = yearMonthOf(farewellAt);
    const farewellDay = kstDateKey(farewellAt);

    const room = await Room.findOne({
      deceasedName,
      $or: [{ roomName }, { roomName: roomShort }],
    })
      .sort({ farewellAt: -1, endAt: -1 })
      .select("_id")
      .lean();

    const fields = {
      funeinFuneralId: funeralId,
      serialNo: String(item.additional_etc1 || "").trim(),
      deceasedName,
      roomShort,
      roomName,
      farewellAt,
      yearMonth: ym,
      hallAmount,
      restaurantAmount,
      storeAmount,
      subtotal,
      discount,
      totalAmount,
      cardAmount: num(item.card),
      cashAmount: num(item.cash),
      roomId: room?._id ?? null,
      source: "funein" as const,
    };

    // 1) funeral id로 기존 건
    let existing = await Settlement.findOne({ funeinFuneralId: funeralId });
    // 2) 예전/수동 건: 같은 고인·호실·발인일
    if (!existing) {
      const dayStart = new Date(`${farewellDay}T00:00:00+09:00`);
      const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
      existing = await Settlement.findOne({
        deceasedName,
        roomShort,
        farewellAt: { $gte: dayStart, $lt: dayEnd },
      });
    }

    if (existing) {
      Object.assign(existing, fields);
      await existing.save();
      updated++;
      continue;
    }

    try {
      await Settlement.create(fields);
      created++;
    } catch (err: unknown) {
      // unique 충돌이면 이미 있는 건 → 갱신으로 처리
      const code =
        err && typeof err === "object" && "code" in err
          ? Number((err as { code?: number }).code)
          : 0;
      if (code === 11000) {
        await Settlement.findOneAndUpdate(
          { funeinFuneralId: funeralId },
          { $set: fields },
          { upsert: false }
        );
        updated++;
      } else {
        throw err;
      }
    }
  }

  return {
    created,
    updated,
    skipped,
    /** 하위 호환: 반영된 총 건수 */
    upserted: created + updated,
  };
}

export async function syncSettlementsFromFunein(opts?: {
  /** 포함할 과거 개월 수 (현재 달 포함). 기본 6 */
  months?: number;
}) {
  if (!hasFuneinCredentials()) {
    return {
      ok: false as const,
      upserted: 0,
      skipped: 0,
      notes: [
        "FUNEIN_USERNAME/PASSWORD가 없어 정산을 동기화하지 못했습니다.",
      ],
    };
  }

  let cookie = "";
  try {
    cookie = await loginFuneinSession();
  } catch (err) {
    return {
      ok: false as const,
      upserted: 0,
      skipped: 0,
      notes: [
        err instanceof Error
          ? err.message
          : "funein 로그인에 실패했습니다. 아이디/비밀번호를 확인하세요.",
      ],
    };
  }
  if (!cookie) {
    return {
      ok: false as const,
      upserted: 0,
      skipped: 0,
      notes: ["funein 로그인에 실패했습니다."],
    };
  }

  const months = Math.max(1, Math.min(24, opts?.months ?? 6));
  const now = new Date();
  const { year: cy, month: cm } = kstYearMonth(now);

  const notes: string[] = [];
  const collected: FuneinSettlementItem[] = [];

  for (let i = 0; i < months; i++) {
    let y = cy;
    let m = cm - i;
    while (m <= 0) {
      m += 12;
      y -= 1;
    }
    try {
      const items = await fetchSettlementMonth(cookie, y, m);
      collected.push(...items);
      notes.push(`${y}-${pad2(m)}: ${items.length}건`);
    } catch (err) {
      notes.push(
        `${y}-${pad2(m)}: ${err instanceof Error ? err.message : "조회 실패"}`
      );
    }
  }

  const { created, updated, skipped, upserted } =
    await upsertFuneinSettlementItems(collected);
  notes.push(
    `동기화 완료: 신규 ${created}건, 갱신 ${updated}건` +
      (skipped ? `, 건너뜀 ${skipped}건` : "") +
      " (기존 funeral id는 재저장하지 않고 덮어씁니다)"
  );

  return { ok: true as const, created, updated, upserted, skipped, notes };
}

export function serializeSettlement(doc: Record<string, unknown>) {
  return {
    id: String(doc._id),
    funeinFuneralId: String(doc.funeinFuneralId || ""),
    serialNo: String(doc.serialNo || ""),
    deceasedName: String(doc.deceasedName || ""),
    roomShort: String(doc.roomShort || ""),
    roomName: String(doc.roomName || ""),
    farewellAt: doc.farewellAt,
    farewellDate: doc.farewellAt
      ? kstDateKey(doc.farewellAt as Date)
      : "",
    yearMonth: String(doc.yearMonth || ""),
    hallAmount: num(doc.hallAmount),
    restaurantAmount: num(doc.restaurantAmount),
    storeAmount: num(doc.storeAmount),
    subtotal: num(doc.subtotal),
    discount: num(doc.discount),
    totalAmount: num(doc.totalAmount),
    cardAmount: num(doc.cardAmount),
    cashAmount: num(doc.cashAmount),
    source: String(doc.source || "funein"),
  };
}
