"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { SITE_MANAGE_EXTRA_LINKS } from "@/lib/site-menu";
import { SITE_MANAGE_LINKS } from "@/lib/sitemap";

const workLinks = [
  { href: "/admin/consultations", label: "상담 신청 리스트" },
  { href: "/admin/consultations/status", label: "상담 현황" },
  { href: "/admin/sms", label: "문자 발송/답변" },
  { href: "/admin/rooms", label: "상주/빈소 등록" },
] as const;

function isSiteManageActive(
  pathname: string,
  href: string,
  pageKey: string | null
) {
  if (href === "/admin/home") return pathname === "/admin/home";
  if (href.includes("key=")) {
    const key = href.split("key=")[1]?.split("&")[0];
    return pathname.startsWith("/admin/pages") && pageKey === key;
  }
  return pathname.startsWith(href);
}

export function AdminNav() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const pageKey = searchParams.get("key");
  const router = useRouter();
  const [role, setRole] = useState("");

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => setRole(data?.session?.role || ""));
  }, []);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <aside className="admin-nav">
      <div className="admin-brand">
        <strong>IHFC 관리</strong>
        <span>홈페이지관리 · 업무관리</span>
      </div>
      <nav>
        <Link href="/admin" className={pathname === "/admin" ? "active" : undefined}>
          관리 사이트맵
        </Link>
        <div className="admin-group">
          <div className="admin-group-title">공개 사이트</div>
          <Link href="/" target="_blank">
            사이트 보기
          </Link>
        </div>
        <div className="admin-group">
          <div className="admin-group-title">홈페이지관리</div>
          {SITE_MANAGE_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={
                isSiteManageActive(pathname, link.href, pageKey)
                  ? "active"
                  : undefined
              }
            >
              {link.label}
            </Link>
          ))}
        </div>
        <div className="admin-group">
          <div className="admin-group-title">부가 설정</div>
          {SITE_MANAGE_EXTRA_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={pathname.startsWith(link.href) ? "active" : undefined}
            >
              {link.label}
            </Link>
          ))}
        </div>
        <div className="admin-group">
          <div className="admin-group-title">업무관리</div>
          {workLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={pathname.startsWith(link.href) ? "active" : undefined}
            >
              {link.label}
            </Link>
          ))}
        </div>
        {role === "supervisor" && (
          <Link
            href="/admin/supervisor"
            className={pathname.startsWith("/admin/supervisor") ? "active" : undefined}
          >
            슈퍼바이저 통계
          </Link>
        )}
      </nav>
      <div className="admin-nav-foot">
        <Link href="/" target="_blank">
          사이트 보기
        </Link>
        <button type="button" onClick={logout}>
          로그아웃
        </button>
      </div>
    </aside>
  );
}