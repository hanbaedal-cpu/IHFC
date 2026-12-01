import {
  ABOUT_IMAGE_LOCAL,
  FACILITIES,
  HERO_IMAGE,
  NAV_ITEMS,
} from "@/lib/site-content";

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

const SUBMENU_IMAGES: Record<(typeof NAV_ITEMS)[number]["key"], string> = {
  about: ABOUT_IMAGE_LOCAL,
  facilities: FACILITIES[0].image,
  guide:
    "https://readdy.ai/api/search-image?query=Calm%20Korean%20funeral%20ceremony%20guidance%20scene%20with%20white%20chrysanthemums%2C%20soft%20natural%20light%2C%20sage%20green%20and%20ivory%20tones%2C%20respectful%20interior%20photography&width=900&height=600&seq=guide-preview-01&orientation=landscape",
  status:
    "https://readdy.ai/api/search-image?query=Quiet%20modern%20funeral%20hall%20corridor%20with%20soft%20daylight%2C%20neutral%20beige%20and%20sage%20green%20tones%2C%20clean%20architecture%20photography&width=900&height=600&seq=status-preview-01&orientation=landscape",
  location: ABOUT_IMAGE_LOCAL,
};

/** 공개 메뉴 기준: 메인 홈 + 5개 서브메뉴 (동일 이미지) */
export const HOME_MENU_LINKS: SitemapLink[] = [
  { href: "/", label: "메인 홈", image: HERO_IMAGE },
  ...NAV_ITEMS.map((item) => ({
    href: item.href,
    label: item.label,
    image: SUBMENU_IMAGES[item.key],
  })),
];

/** 홈페이지관리: 공개 메뉴와 1:1, 동일 이미지·디스플레이 */
export const SITE_MANAGE_LINKS: SitemapLink[] = [
  { href: "/admin/home", label: "메인 홈", image: HERO_IMAGE },
  ...NAV_ITEMS.map((item) => ({
    href: `/admin/pages?key=${item.key}`,
    label: item.label,
    image: SUBMENU_IMAGES[item.key],
  })),
];

export function getManagePreviewImage(key: string) {
  if (key === "home" || key === "main") return HERO_IMAGE;
  return SUBMENU_IMAGES[key as keyof typeof SUBMENU_IMAGES] || HERO_IMAGE;
}

/** 관리·공개 사이트맵 공통 구조 */
export const SITEMAP_CARDS: SitemapCard[] = [
  {
    key: "homepage",
    title: "홈페이지",
    desc: "메인 홈과 5개 서브메뉴로 이동합니다.",
    accent: "home",
    visual: true,
    links: HOME_MENU_LINKS,
  },
  {
    key: "site",
    title: "홈페이지관리",
    desc: "메인 홈과 5개 서브메뉴를 홈페이지와 같은 화면으로 관리합니다.",
    accent: "site",
    visual: true,
    links: SITE_MANAGE_LINKS,
  },
  {
    key: "work",
    title: "업무관리",
    desc: "상담·빈소·문자 등 운영 업무를 처리합니다.",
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
