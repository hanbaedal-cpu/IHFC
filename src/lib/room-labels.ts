/** 표시용 짧은 빈소명 ("101호(특실)" → "101호") */
export function shortRoomLabel(roomName: string) {
  const m = roomName.match(/^(\d+호)/);
  return m?.[1] || roomName;
}
