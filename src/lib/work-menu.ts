/** 업무관리 메뉴 (사이트맵·AdminNav 공통) */
export const WORK_MANAGE_LINKS = [
  { href: "/admin/consultations", label: "상담 신청 리스트" },
  { href: "/admin/consultations/status", label: "상조팀장 등록" },
  { href: "/admin/sms", label: "SMS, MMS 발송" },
  { href: "/admin/kakao", label: "카카오톡 보내기" },
  { href: "/admin/consent-request", label: "동의 요청 발송" },
  { href: "/admin/sms-status", label: "문자 수신 현황" },
  { href: "/admin/gallery", label: "갤러리" },
] as const;
