/** 업무관리 메뉴 (사이트맵·AdminNav 공통) */
export const WORK_MANAGE_LINKS = [
  { href: "/admin/consultations", label: "상담 신청 리스트" },
  { href: "/admin/consultations/status", label: "상조팀장 등록" },
  { href: "/admin/sms", label: "상조팀장 리스트" },
  { href: "/admin/rooms", label: "상주/빈소 등록" },
  { href: "/admin/room-status", label: "상주/빈소 현황" },
  { href: "/admin/gallery", label: "갤러리" },
  { href: "/admin/visits", label: "방문 통계" },
] as const;