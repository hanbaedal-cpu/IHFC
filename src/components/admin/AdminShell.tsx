"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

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

  const cmsLayout = pathname.startsWith("/admin/cms");

  if (cmsLayout) {
    return <div className="admin-shell admin-shell-cms">{children}</div>;
  }

  return (
    <div className="admin-shell admin-shell-sitemap">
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
  );
}