/** 빈소 4실 (표시 순서 고정) */
export const ROOM_OPTIONS = [
  "101호(특실)",
  "102호(일반실)",
  "201호(VIP)",
  "202호(특실)",
] as const;

/** 빈소별 파스텔 색상 (달력·현황판·목록 공통) */
export const ROOM_COLORS: Record<string, { bg: string; border: string; text: string }> = {
  "101호(특실)": { bg: "#d4e6f9", border: "#9ec3ea", text: "#1f4a77" },
  "102호(일반실)": { bg: "#fbdcd2", border: "#f0b3a1", text: "#7a3a28" },
  "201호(VIP)": { bg: "#e2d8f5", border: "#bba9e3", text: "#4a3a7a" },
  "202호(특실)": { bg: "#d2eed6", border: "#a2d6aa", text: "#2c5f36" },
};

const FALLBACK_COLOR = { bg: "#e9e9e9", border: "#cfcfcf", text: "#555" };

export function roomColor(roomName: string) {
  return ROOM_COLORS[roomName] ?? FALLBACK_COLOR;
}

export type RoomStatus = "preparing" | "active" | "closed";

export const ROOM_STATUS_LABEL: Record<string, string> = {
  preparing: "준비중",
  active: "진행중",
  closed: "종료",
};

/**
 * 공개 화면용 조회 조건: 종료 처리되지 않았고, 이용 시간(발인 일시)이 지나지 않은 빈소.
 * 발인 일시가 없는 옛 데이터는 endAt 기준.
 * (저장·비교는 절대 시각 기준이고, 입력과 표시의 모든 시간 계산은 KST(Asia/Seoul)이다.)
 */
export function publicRoomQuery(now = new Date()) {
  return {
    status: { $in: ["preparing", "active"] },
    $or: [
      { farewellAt: { $gt: now } },
      { farewellAt: null, endAt: { $gt: now } },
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

/** 같은 빈소 점유 구간이 겹치는 기존 일정을 찾는다. (끝=시작은 허용, 종료 처리된 일정은 제외) */
export function findRoomConflict<T extends Span>(
  candidate: { roomName: string; startAt: Date; endAt: Date; excludeId?: string },
  existing: T[]
): T | null {
  const s = candidate.startAt.getTime();
  const e = candidate.endAt.getTime();
  for (const item of existing) {
    if (item.roomName !== candidate.roomName) continue;
    if (item.status === "closed") continue;
    if (candidate.excludeId && item.id === candidate.excludeId) continue;
    const is = new Date(item.startAt).getTime();
    const ie = new Date(item.endAt).getTime();
    if (is < e && ie > s) return item;
  }
  return null;
}
