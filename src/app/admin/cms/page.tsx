"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { CmsWorkbench } from "@/components/admin/CmsWorkbench";
import { CmsHomeEditor } from "@/components/admin/cms/CmsHomeEditor";
import { CmsPageEditor } from "@/components/admin/cms/CmsPageEditor";
import { CmsLocationEditor } from "@/components/admin/cms/CmsLocationEditor";
import { resolveCmsSlug } from "@/lib/cms-slug";
import type { SitePageKey } from "@/lib/site-menu";

function CmsPageInner() {
  const searchParams = useSearchParams();
  const activeKey = resolveCmsSlug(searchParams.get("slug"));

  return (
    <CmsWorkbench>
      {activeKey === "home" ? (
        <CmsHomeEditor />
      ) : activeKey === "location" ? (
        <CmsLocationEditor />
      ) : (
        <CmsPageEditor pageKey={activeKey as Exclude<SitePageKey, "home">} />
      )}
    </CmsWorkbench>
  );
}

export default function AdminCmsPage() {
  return (
    <Suspense fallback={<div className="cms-workbench-loading">불러오는 중…</div>}>
      <CmsPageInner />
    </Suspense>
  );
}