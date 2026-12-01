"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { SiteHeader } from "@/components/home/SiteHeader";
import { getCmsMenuItem, resolveCmsSlug } from "@/lib/cms-slug";
import { SITE_PAGE_MENU } from "@/lib/site-menu";

export function CmsPublicHeader() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const onCms = pathname.startsWith("/admin/cms");
  const activeKey = onCms
    ? resolveCmsSlug(searchParams.get("slug"))
    : "home";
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
      href: item.publicHref,
      label: item.label,
    })
  );

  return (
    <div className="cms-public-header">
      <SiteHeader
        siteName={siteName}
        activePath={onCms ? current.publicHref : ""}
        brandHref="/"
        locale="ko"
        navItems={navItems}
        labels={{
          sitemap: "사이트맵",
          siteManage: "홈페이지관리",
          workManage: "업무관리",
          login: "로그인",
          logout: "로그아웃",
          menu: "메뉴",
          brandHome: "홈으로 이동",
          mainNav: "주요 메뉴",
        }}
      />
    </div>
  );
}