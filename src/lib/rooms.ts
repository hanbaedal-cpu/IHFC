/** 빈소 4실 (표시 순서 고정) */
export const ROOM_OPTIONS = [
  "101호(특실)",
  "102호(일반실)",
  "201호(VIP)",
  "202호(특실)",
] as const;

export type RoomStatus = "preparing" | "active" | "closed";

export const ROOM_STATUS_LABEL: Record<string, string> = {
  preparing: "준비중",
  active: "진행중",
  closed: "종료",
};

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
