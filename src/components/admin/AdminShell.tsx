"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense } from "react";
import { AdminNav } from "@/components/admin/AdminNav";

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <div className="admin-shell">
      <Suspense
        fallback={
          <aside className="admin-nav" aria-hidden>
            <div className="admin-brand">
              <strong>IHFC 관리</strong>
            </div>
          </aside>
        }
      >
        <AdminNav />
      </Suspense>
      <div className="admin-shell-body">
        <header className="admin-topbar">
          <div className="admin-topbar-brand">
            <strong>IHFC 관리</strong>
            <Link href="/admin" className={pathname === "/admin" ? "active" : undefined}>
              관리 사이트맵
            </Link>
          </div>
          <div className="admin-topbar-actions">
            <Link href="/" target="_blank">
              사이트 보기
            </Link>
            <button type="button" onClick={logout}>
              로그아웃
            </button>
          </div>
        </header>
        <div className="admin-main">{children}</div>
      </div>
    </div>
  );
}