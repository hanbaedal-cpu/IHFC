import { SITE_PAGE_MENU, type SitePageKey } from "@/lib/site-menu";

/** 외부 CMS와 동일하게 쓰는 slug 별칭 (예: procedure → 이용안내) */
const SLUG_TO_KEY: Record<string, SitePageKey> = {
  procedure: "guide",
};

export function cmsAdminHref(key: SitePageKey) {
  return `/admin/cms?slug=${key}`;
}

export function resolveCmsSlug(raw: string | null | undefined): SitePageKey {
  const slug = (raw || "home").trim().toLowerCase();
  if (slug === "home" || slug === "main") return "home";
  if (SLUG_TO_KEY[slug]) return SLUG_TO_KEY[slug];
  const match = SITE_PAGE_MENU.find((item) => item.key === slug);
  return match?.key ?? "home";
}

export function getCmsMenuItem(key: SitePageKey) {
  return (
    SITE_PAGE_MENU.find((item) => item.key === key) ?? SITE_PAGE_MENU[0]
  );
}