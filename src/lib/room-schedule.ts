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
