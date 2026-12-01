"use client";

import { Suspense } from "react";
import { CmsPublicHeader } from "@/components/admin/cms/CmsPublicHeader";

export function CmsWorkbench({ children }: { children: React.ReactNode }) {
  return (
    <div className="cms-workbench cms-workbench-full">
      <Suspense fallback={null}>
        <CmsPublicHeader />
      </Suspense>
      {children}
    </div>
  );
}