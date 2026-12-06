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
