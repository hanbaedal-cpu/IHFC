/** 빈소 4실 + 무빈소 3 + 가족장 (표시 순서 고정) */
export const ROOM_OPTIONS = [
  "101호(특실)",
  "102호(일반실)",
  "201호(VIP)",
  "202호(특실)",
  "무빈소1",
  "무빈소2",
  "무빈소3",
  "가족장",
] as const;

/** 호실 빈소만 (현황 카드 등) */
export const ROOM_BINSO_OPTIONS = [
  "101호(특실)",
  "102호(일반실)",
  "201호(VIP)",
  "202호(특실)",
] as const;

/** 무빈소·가족장 (호실 외) */
export const ROOM_NO_BINSO_OPTIONS = [
  "무빈소1",
  "무빈소2",
  "무빈소3",
  "가족장",
] as const;

/** 빈소별 파스텔 8색 (달력·현황 카드·범례 공통) */
export const ROOM_COLORS: Record<string, { bg: string; border: string; text: string }> = {
  "101호(특실)": { bg: "#d6e9fb", border: "#8ebbe8", text: "#1e4d7a" },
  "102호(일반실)": { bg: "#fde0d6", border: "#efa890", text: "#7a3524" },
  "201호(VIP)": { bg: "#e6dcf8", border: "#b6a0e4", text: "#4a3478" },
  "202호(특실)": { bg: "#d5f0da", border: "#95d09f", text: "#275c32" },
  무빈소1: { bg: "#fff0d6", border: "#efc87a", text: "#7a5618" },
  무빈소2: { bg: "#ddeff2", border: "#8fc4cd", text: "#2f5c64" },
  무빈소3: { bg: "#e8f0e4", border: "#a8c49a", text: "#3d5a34" },
  가족장: { bg: "#f8e0ec", border: "#e0a0c0", text: "#6b3050" },
};

/** 이전 이름으로 저장된 빈소용 파스텔 (이름 기준으로 고정 선택) */
const FALLBACK_COLORS = [
  { bg: "#d4e6f9", border: "#9ec3ea", text: "#1f4a77" },
  { bg: "#fbdcd2", border: "#f0b3a1", text: "#7a3a28" },
  { bg: "#e2d8f5", border: "#bba9e3", text: "#4a3a7a" },
  { bg: "#d2eed6", border: "#a2d6aa", text: "#2c5f36" },
  { bg: "#fdeed3", border: "#ecd9a8", text: "#7a5c1e" },
];

export function roomColor(roomName: string) {
  const fixed = ROOM_COLORS[roomName];
  if (fixed) return fixed;
  // 이전 이름으로 저장된 빈소도 종료(회색)와 구분되게 파스텔로 표시
  let hash = 0;
  for (let i = 0; i < roomName.length; i++) {
    hash = (hash * 31 + roomName.charCodeAt(i)) >>> 0;
  }
  return FALLBACK_COLORS[hash % FALLBACK_COLORS.length];
}

export type RoomStatus = "reserved" | "preparing" | "active" | "closed";

export const ROOM_STATUS_LABEL: Record<string, string> = {
  reserved: "예약",
  preparing: "준비중",
  active: "진행중",
  closed: "종료",
};

/** 입실 후 준비중으로 두는 시간 */
export const ROOM_PREP_MS = 2 * 60 * 60 * 1000;

/**
 * 빈소 상태는 저장된 값이 아니라 시각으로 정한다. 비교는 절대 시각이고,
 * 입실·발인 입력은 KST로 해석해 저장한 값이다.
 * - 입실 전: 예약
 * - 입실 후 2시간: 준비중
 * - 그 뒤 ~ 발인 전: 진행중
 * - 발인 시각 이후: 종료
 */
export function deriveRoomStatus(
  startAt?: Date | string | null,
  endAt?: Date | string | null,
  now = new Date()
): RoomStatus {
  const start = startAt == null || startAt === "" ? null : new Date(startAt);
  const end = endAt == null || endAt === "" ? null : new Date(endAt);
  if (!start || !end || Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return "reserved";
  }
  const n = now.getTime();
  if (n >= end.getTime()) return "closed";
  if (n < start.getTime()) return "reserved";
  if (n < start.getTime() + ROOM_PREP_MS) return "preparing";
  return "active";
}

/** 발인 후 공개 목록에 회색으로 남겨 두는 시간 */
export const PUBLIC_ROOM_HOLD_MS = 48 * 60 * 60 * 1000;

/** 빈소 이용 종료 시각. 발인 일시가 없으면 옛 데이터의 endAt. */
export function roomUsageEnd(
  farewellAt?: Date | string | null,
  endAt?: Date | string | null
) {
  const raw = farewellAt ?? endAt;
  if (raw == null || raw === "") return null;
  const date = raw instanceof Date ? raw : new Date(raw);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** 발인 일시(KST로 저장된 절대 시각)가 지났는지 */
export function isFarewellPassed(
  farewellAt?: Date | string | null,
  endAt?: Date | string | null,
  now = new Date()
) {
  const end = roomUsageEnd(farewellAt, endAt);
  return !!end && end.getTime() <= now.getTime();
}

/**
 * 공개 화면용 조회 조건.
 * - 발인 후 48시간 이내만 노출 (발인 없으면 endAt 기준)
 * - 현황판에서 빠져 closed 된 건은 발인 전이라도 숨김
 * - 발인이 지난 closed 건만 48시간 동안 회색으로 남김
 * (비교는 절대 시각이고, 입력·표시의 시간 계산은 KST(Asia/Seoul)이다.)
 */
export function publicRoomQuery(now = new Date()) {
  const cutoff = new Date(now.getTime() - PUBLIC_ROOM_HOLD_MS);
  return {
    $and: [
      {
        $or: [
          { farewellAt: { $gt: cutoff } },
          { farewellAt: null, endAt: { $gt: cutoff } },
        ],
      },
      {
        $or: [
          { status: { $ne: "closed" } },
          { farewellAt: { $lte: now, $gt: cutoff } },
          { farewellAt: null, endAt: { $lte: now, $gt: cutoff } },
        ],
      },
    ],
  };
}

type Span = {
  id?: string;
  roomName: string;
  startAt: Date | string;
  endAt: Date | string;
  status?: string;
  deceasedName?: string;
};

/** 같은 빈소 점유 구간이 겹치는 기존 일정을 찾는다. (끝=시작은 허용) */
export function findRoomConflict<T extends Span>(
  candidate: { roomName: string; startAt: Date; endAt: Date; excludeId?: string },
  existing: T[]
): T | null {
  const s = candidate.startAt.getTime();
  const e = candidate.endAt.getTime();
  for (const item of existing) {
    if (item.roomName !== candidate.roomName) continue;
    if (candidate.excludeId && item.id === candidate.excludeId) continue;
    const is = new Date(item.startAt).getTime();
    const ie = new Date(item.endAt).getTime();
    if (is < e && ie > s) return item;
  }
  return null;
}
