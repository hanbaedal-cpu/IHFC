"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { cmsAdminHref, getCmsMenuItem, resolveCmsSlug } from "@/lib/cms-slug";
import { SITE_PAGE_MENU } from "@/lib/site-menu";

export function CmsWorkbench({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const slug = searchParams.get("slug");
  const activeKey = resolveCmsSlug(slug);
  const current = getCmsMenuItem(activeKey);
  const onCms = pathname.startsWith("/admin/cms");

  return (
    <div className={onCms ? "cms-workbench cms-workbench-full" : "cms-workbench"}>
      <header className="cms-workbench-head">
        <div>
          <p className="cms-workbench-eyebrow">홈페이지관리</p>
          <h1>{current.label}</h1>
          <p>미리보기에서 슬롯을 클릭한 뒤 우측 패널에서 편집합니다.</p>
        </div>
        <div className="cms-workbench-head-actions">
          <Link
            className="btn btn-ghost"
            href={current.publicHref}
            target="_blank"
          >
            공개 보기
          </Link>
          <Link className="cms-workbench-link" href="/admin">
            사이트맵
          </Link>
        </div>
      </header>
      <nav className="cms-workbench-tabs" aria-label="페이지 선택">
        {SITE_PAGE_MENU.map((item) => (
          <Link
            key={item.key}
            href={cmsAdminHref(item.key)}
            className={
              activeKey === item.key
                ? "cms-workbench-tab active"
                : "cms-workbench-tab"
            }
            scroll={false}
          >
            {item.label}
          </Link>
        ))}
      </nav>
      {children}
    </div>
  );
}