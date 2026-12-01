import {
  ABOUT_IMAGE_LOCAL,
  FACILITIES,
  HERO_IMAGE,
  NAV_ITEMS,
} from "@/lib/site-content";
export type MenuVisualLink = {
  href: string;
  label: string;
  image?: string;
};

function adminCmsHref(key: string) {
  return `/admin/cms?slug=${key}`;
}

/** 공개 홈 + 5개 서브메뉴 (요청 명칭 기준 단일 정의) */
export const SITE_PAGE_MENU = [
  {
    key: "home",
    label: "메인홈",
    publicHref: "/",
    adminHref: adminCmsHref("home"),
  },
  {
    key: "about",
    label: "장례식장안내",
    publicHref: "/about",
    adminHref: adminCmsHref("about"),
  },
  {
    key: "facilities",
    label: "시설안내",
    publicHref: "/facilities",
    adminHref: adminCmsHref("facilities"),
  },
  {
    key: "guide",
    label: "이용안내",
    publicHref: "/guide",
    adminHref: adminCmsHref("guide"),
  },
  {
    key: "status",
    label: "빈소현황",
    publicHref: "/status",
    adminHref: adminCmsHref("status"),
  },
  {
    key: "location",
    label: "오시는길",
    publicHref: "/location",
    adminHref: adminCmsHref("location"),
  },
] as const;

export type SitePageKey = (typeof SITE_PAGE_MENU)[number]["key"];

const SUBMENU_IMAGES: Record<(typeof NAV_ITEMS)[number]["key"], string> = {
  about: ABOUT_IMAGE_LOCAL,
  facilities: FACILITIES[0].image,
  guide:
    "https://readdy.ai/api/search-image?query=Calm%20Korean%20funeral%20ceremony%20guidance%20scene%20with%20white%20chrysanthemums%2C%20soft%20natural%20light%2C%20sage%20green%20and%20ivory%20tones%2C%20respectful%20interior%20photography&width=900&height=600&seq=guide-preview-01&orientation=landscape",
  status:
    "https://readdy.ai/api/search-image?query=Quiet%20modern%20funeral%20hall%20corridor%20with%20soft%20daylight%2C%20neutral%20beige%20and%20sage%20green%20tones%2C%20clean%20architecture%20photography&width=900&height=600&seq=status-preview-01&orientation=landscape",
  location: ABOUT_IMAGE_LOCAL,
};

export function getMenuPreviewImage(key: string) {
  if (key === "home" || key === "main") return HERO_IMAGE;
  return SUBMENU_IMAGES[key as keyof typeof SUBMENU_IMAGES] || HERO_IMAGE;
}

export function buildPublicMenuLinks(): MenuVisualLink[] {
  return SITE_PAGE_MENU.map((item) => ({
    href: item.publicHref,
    label: item.label,
    image: getMenuPreviewImage(item.key),
  }));
}

/** 홈페이지관리 하위 부가 설정 (6개 메뉴 하단) */
export const SITE_MANAGE_EXTRA_LINKS = [
  { href: "/admin/sns", label: "SNS 관리" },
  { href: "/admin/popups", label: "팝업 관리" },
] as const;

/** 헤더 소메뉴 · 사이트맵 · AdminNav 공통 */
export function buildSiteManageLinks(): MenuVisualLink[] {
  return [
    ...SITE_PAGE_MENU.map((item) => ({
      href: item.adminHref,
      label: item.label,
    })),
    ...SITE_MANAGE_EXTRA_LINKS.map((item) => ({
      href: item.href,
      label: item.label,
    })),
  ];
}