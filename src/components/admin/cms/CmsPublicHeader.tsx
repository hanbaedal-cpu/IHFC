"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { SiteHeader } from "@/components/home/SiteHeader";
import { cmsAdminHref, getCmsMenuItem, resolveCmsSlug } from "@/lib/cms-slug";
import { SITE_PAGE_MENU } from "@/lib/site-menu";

export function CmsPublicHeader() {
  const searchParams = useSearchParams();
  const activeKey = resolveCmsSlug(searchParams.get("slug"));
  const current = getCmsMenuItem(activeKey);
  const [siteName, setSiteName] = useState("근로복지공단 인천병원 장례식장");

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((data) => {
        if (data?.settings?.siteName) setSiteName(data.settings.siteName);
      })
      .catch(() => undefined);
  }, []);

  const navItems = SITE_PAGE_MENU.filter((item) => item.key !== "home").map(
    (item) => ({
      href: cmsAdminHref(item.key),
      label: item.label,
    })
  );

  return (
    <div className="cms-public-header">
      <SiteHeader
        siteName={siteName}
        activePath={cmsAdminHref(activeKey)}
        brandHref={cmsAdminHref("home")}
        locale="ko"
        navItems={navItems}
        labels={{
          sitemap: "사이트맵",
          siteManage: "홈페이지관리",
          workManage: "업무관리",
        }}
      />
    </div>
  );
}