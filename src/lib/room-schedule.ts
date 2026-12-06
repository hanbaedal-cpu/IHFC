/** 입관 표시용: encoffinAt 없으면 입실(startAt)을 사용 */
export function roomEncoffinAt(room: {
  encoffinAt?: Date | string | null;
  startAt?: Date | string | null;
}) {
  const raw = room.encoffinAt ?? room.startAt;
  if (raw == null || raw === "") return null;
  const date = raw instanceof Date ? raw : new Date(raw);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** 발인 표시용 */
export function roomFarewellAt(room: {
  farewellAt?: Date | string | null;
  endAt?: Date | string | null;
}) {
  const raw = room.farewellAt ?? room.endAt;
  if (raw == null || raw === "") return null;
  const date = raw instanceof Date ? raw : new Date(raw);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * 입실 시각이 없을 때(공개 뷰어는 입관/발인만 제공) 3일장 관례로
 * 입관과 같은 시각의 하루 전을 입실로 둔다. (manage2 「3일장」 버튼과 동일)
 */
export function inferStartAtFromEncoffin(encoffinAt: Date): Date {
  return new Date(encoffinAt.getTime() - 24 * 60 * 60 * 1000);
}

/**
 * 달력·현황판 점유 시작.
 * 입실이 입관과 같으면(옛 동기화) 3일장 기준으로 하루 전을 쓴다.
 */
export function occupancyStartAt(room: {
  startAt?: Date | string | null;
  encoffinAt?: Date | string | null;
}): Date | null {
  const startRaw = room.startAt;
  const encoffinRaw = room.encoffinAt ?? room.startAt;
  if (startRaw == null || startRaw === "") return null;
  const start = startRaw instanceof Date ? startRaw : new Date(startRaw);
  const encoffin =
    encoffinRaw == null || encoffinRaw === ""
      ? start
      : encoffinRaw instanceof Date
        ? encoffinRaw
        : new Date(encoffinRaw);
  if (Number.isNaN(start.getTime())) return null;
  if (
    !Number.isNaN(encoffin.getTime()) &&
    Math.abs(start.getTime() - encoffin.getTime()) < 60_000
  ) {
    return inferStartAtFromEncoffin(encoffin);
  }
  return start;
}
