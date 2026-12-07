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
  const [phone, setPhone] = useState("032-500-0444");
  const [notice, setNotice] = useState(
    "근로복지공단 인천병원 장례식장은 24시간 상담 및 고인 이송을 지원합니다."
  );

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((data) => {
        if (data?.settings?.siteName) setSiteName(data.settings.siteName);
        if (data?.settings?.phone) setPhone(data.settings.phone);
        if (data?.settings?.notice) setNotice(data.settings.notice);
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
        phone={phone}
        notice={notice}
        navItems={navItems}
        labels={{
          sitemap: "사이트맵",
          siteManage: "홈페이지관리",
          workManage: "업무관리",
          mgmtManage: "경영관리",
          systemManage: "시스템관리",
          login: "로그인",
          logout: "로그아웃",
          menu: "메뉴",
          brandHome: "홈으로 이동",
          mainNav: "주요 메뉴",
          consult24: "24시간 상담",
        }}
      />
    </div>
  );
}