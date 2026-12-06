/** 표시용 짧은 빈소명 ("101호(특실)" → "101호", 무빈소·가족장 유지) */
export function shortRoomLabel(roomName: string) {
  const m = roomName.match(/^(\d+호)/);
  if (m?.[1]) return m[1];
  const noBinso = roomName.match(/^무빈소\s*([123])/);
  if (noBinso) return `무빈소${noBinso[1]}`;
  if (/^가족장/.test(roomName)) return "가족장";
  return roomName;
}
