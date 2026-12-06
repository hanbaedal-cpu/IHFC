/** 경영관리 메뉴 (사이트맵·헤더 공통) */
export const MGMT_MANAGE_LINKS = [
  { href: "/admin/rooms", label: "빈소 일정표" },
  { href: "/admin/room-status", label: "상주/빈소 현황" },
  { href: "/admin/settlements", label: "정산 조회" },
  { href: "/admin/visits", label: "방문 통계" },
] as const;
