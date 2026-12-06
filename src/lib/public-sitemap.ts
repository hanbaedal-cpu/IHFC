import {
  SITE_PAGE_MENU,
  buildSiteManageLinks,
} from "@/lib/site-menu";
import { WORK_MANAGE_LINKS } from "@/lib/work-menu";
import { MGMT_MANAGE_LINKS } from "@/lib/mgmt-menu";
import { cmsAdminHref } from "@/lib/cms-slug";
import { t } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/types";

export type PublicSitemapItem = {
  href: string;
  label: string;
};

export type PublicSitemapColumn = {
  key: string;
  title: string;
  href: string;
  children: PublicSitemapItem[];
};

export type PublicSitemapSection = {
  key: string;
  title: string;
  columns: PublicSitemapColumn[];
};

function pageLabel(locale: Locale, key: string, fallback: string) {
  if (key === "home") return fallback;
  const mapped = t(locale, `nav.${key}`);
  return mapped === `nav.${key}` ? fallback : mapped;
}

/** Carebase형: 섹션 제목 + 컬럼(카테고리 헤더 + 하위 링크) */
export function buildPublicSitemapSections(opts?: {
  locale?: Locale;
  includeStaff?: boolean;
  /** 경영관리 섹션 — ceo만 */
  includeMgmt?: boolean;
}): PublicSitemapSection[] {
  const locale = opts?.locale ?? "ko";

  const homepageTitle = t(locale, "sitemap.section.main");
  const homepage: PublicSitemapSection = {
    key: "homepage",
    title: homepageTitle,
    columns: [
      {
        key: "home",
        title: homepageTitle,
        href: "/",
        children: SITE_PAGE_MENU.map((item) => ({
          href: item.publicHref,
          label: pageLabel(locale, item.key, item.label),
        })),
      },
    ],
  };

  if (!opts?.includeStaff) return [homepage];

  const sections: PublicSitemapSection[] = [
    homepage,
    {
      key: "site",
      title: t(locale, "sitemap.section.menus"),
      columns: [
        {
          key: "cms",
          title: t(locale, "sitemap.section.menus"),
          href: cmsAdminHref("home"),
          children: buildSiteManageLinks().map((item) => ({
            href: item.href,
            label: item.label,
          })),
        },
      ],
    },
    {
      key: "work",
      title: t(locale, "sitemap.section.service"),
      columns: [
        {
          key: "work",
          title: t(locale, "sitemap.section.service"),
          href: WORK_MANAGE_LINKS[0]?.href || "/admin/consultations",
          children: WORK_MANAGE_LINKS.map((item) => ({
            href: item.href,
            label: item.label,
          })),
        },
      ],
    },
  ];

  if (opts?.includeMgmt) {
    sections.push({
      key: "mgmt",
      title: t(locale, "sitemap.section.mgmt"),
      columns: [
        {
          key: "mgmt",
          title: t(locale, "sitemap.section.mgmt"),
          href: MGMT_MANAGE_LINKS[0]?.href || "/admin/rooms",
          children: MGMT_MANAGE_LINKS.map((item) => ({
            href: item.href,
            label: item.label,
          })),
        },
      ],
    });
  }

  return sections;
}
