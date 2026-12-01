"use client";

import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { CmsPublicHeader } from "@/components/admin/cms/CmsPublicHeader";

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  const cmsLayout = pathname.startsWith("/admin/cms");

  return (
    <div
      className={
        cmsLayout ? "admin-shell admin-shell-cms" : "admin-shell admin-shell-work"
      }
    >
      <Suspense fallback={<div className="cms-public-header" />}>
        <CmsPublicHeader />
      </Suspense>
      <div className={cmsLayout ? undefined : "admin-main"}>{children}</div>
    </div>
  );
}