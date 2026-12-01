import {
  buildPublicMenuLinks,
  buildSiteManageLinks,
  getMenuPreviewImage,
} from "@/lib/site-menu";

export type SitemapLink = {
  href: string;
  label: string;
  image?: string;
  external?: boolean;
};

export type SitemapCard = {
  key: "homepage" | "site" | "work";
  title: string;
  desc: string;
  accent: "home" | "site" | "work";
  links: SitemapLink[];
  visual?: boolean;
};

/** 공개 메뉴: 메인홈 + 5개 서브 (썸네일) */
export const HOME_MENU_LINKS: SitemapLink[] = buildPublicMenuLinks();

/** 홈페이지관리: 동일 6개 → 편집 화면 */
export const SITE_MANAGE_LINKS: SitemapLink[] = buildSiteManageLinks();

export function getManagePreviewImage(key: string) {
  return getMenuPreviewImage(key);
}

/** 관리·공개 사이트맵 공통 구조 */
export const SITEMAP_CARDS: SitemapCard[] = [
  {
    key: "homepage",
    title: "홈페이지",
    desc: "메인홈 · 장례식장안내 · 시설안내 · 이용안내 · 빈소현황 · 오시는길",
    accent: "home",
    links: HOME_MENU_LINKS,
    visual: true,
  },
  {
    key: "site",
    title: "홈페이지관리",
    desc: "공개와 동일 6개 화면 편집",
    accent: "site",
    links: SITE_MANAGE_LINKS,
    visual: true,
  },
  {
    key: "work",
    title: "업무관리",
    desc: "상담 · 빈소 · 문자",
    accent: "work",
    links: [
      { href: "/admin/consultations", label: "상담 신청 리스트" },
      { href: "/admin/consultations/status", label: "상담 현황" },
      { href: "/admin/sms", label: "문자 발송/답변" },
      { href: "/admin/rooms", label: "빈소 등록" },
      { href: "/admin/supervisor", label: "슈퍼바이저 통계" },
    ],
  },
];