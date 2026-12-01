import {
  buildSiteManageLinks,
  getMenuPreviewImage,
} from "@/lib/site-menu";

export type SitemapLink = {
  href: string;
  label: string;
  image?: string;
  external?: boolean;
};

/** 홈페이지관리: 6개 → CMS 편집 화면 */
export const SITE_MANAGE_LINKS: SitemapLink[] = buildSiteManageLinks();

export function getManagePreviewImage(key: string) {
  return getMenuPreviewImage(key);
}