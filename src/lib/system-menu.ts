/** 시스템관리 메뉴 (헤더·사이트맵 공통) */

export type SystemMenuLink = { href: string; label: string };

export const SYSTEM_MANUAL_LINKS: SystemMenuLink[] = [
  { href: "/admin/system/manual/homepage", label: "홈페이지 사용설명서" },
  {
    href: "/admin/system/manual/site-manage",
    label: "홈페이지관리 사용설명서",
  },
  { href: "/admin/system/manual/work-manage", label: "업무관리 사용설명서" },
  { href: "/admin/system/manual/mgmt-manage", label: "경영관리 사용설명서" },
  {
    href: "/admin/system/manual/system-ops",
    label: "시스템관리 운영 설명서",
  },
];

export const SYSTEM_TECH_LINKS: SystemMenuLink[] = [
  { href: "/admin/system/tech/architecture", label: "시스템 구조" },
  { href: "/admin/system/tech/manual", label: "테크니컬 매뉴얼" },
  {
    href: "/admin/system/tech/mongodb",
    label: "몽고디비 콜렉션의 구조",
  },
];

export const SYSTEM_UTIL_LINKS: SystemMenuLink[] = [
  { href: "/admin/system/visits", label: "방문 통계" },
  { href: "/admin/system/kakao", label: "카카오톡 보내기" },
  { href: "/admin/system/solapi", label: "솔라피·카카오톡 연동" },
];

export const SYSTEM_MENU_SECTIONS = [
  { key: "manual", title: "사용설명서", links: SYSTEM_MANUAL_LINKS },
  { key: "tech", title: "테크니컬", links: SYSTEM_TECH_LINKS },
  { key: "util", title: "운영", links: SYSTEM_UTIL_LINKS },
] as const;

export const SYSTEM_HOME_HREF = "/admin/system";