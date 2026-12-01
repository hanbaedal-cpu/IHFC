"use client";

import { SitemapVisualLinks } from "@/components/admin/SitemapVisualLinks";
import { SITE_MANAGE_LINKS } from "@/lib/sitemap";

export function SiteManageMenuPanel({
  onNavigate,
  className = "",
}: {
  onNavigate?: () => void;
  className?: string;
}) {
  return (
    <div className={`rd-staff-manage-panel ${className}`.trim()}>
      <p className="rd-staff-manage-panel-lead">공개 홈페이지와 동일한 6개 화면 편집</p>
      <SitemapVisualLinks links={SITE_MANAGE_LINKS} onNavigate={onNavigate} />
    </div>
  );
}