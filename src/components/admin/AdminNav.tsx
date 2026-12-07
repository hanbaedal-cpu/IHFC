"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SITE_MANAGE_EXTRA_LINKS } from "@/lib/site-menu";
import { SITE_MANAGE_LINKS } from "@/lib/sitemap";
import { WORK_MANAGE_LINKS } from "@/lib/work-menu";
import { MGMT_MANAGE_LINKS } from "@/lib/mgmt-menu";
import {
  SYSTEM_HOME_HREF,
  SYSTEM_MANUAL_LINKS,
  SYSTEM_TECH_LINKS,
  SYSTEM_UTIL_LINKS,
} from "@/lib/system-menu";
import {
  canAccessMgmt,
  canAccessSiteWork,
  canAccessSystem,
} from "@/lib/auth-roles";

function isSiteManageActive(
  pathname: string,
  href: string,
  slug: string | null
) {
  if (!pathname.startsWith("/admin/cms")) return false;
  const match = href.match(/slug=([^&]+)/);
  const key = match?.[1] ?? null;
  return key !== null && slug === key;
}

export function AdminNav() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const slug = searchParams.get("slug");
  const router = useRouter();
  const [role, setRole] = useState<string | undefined>();

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => {
        setRole(data?.session?.role);
      })
      .catch(() => setRole(undefined));
  }, []);

  const showSiteWork = canAccessSiteWork(role);
  const showMgmt = canAccessMgmt(role);
  const showSystem = canAccessSystem(role);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <aside className="admin-nav">
      <div className="admin-brand">
        <strong>IHFC 관리</strong>
        <span>
          {showSiteWork ? "홈페이지관리 · 업무관리" : ""}
          {showMgmt ? " · 경영관리" : ""}
          {showSystem ? " · 시스템관리" : ""}
        </span>
      </div>
      <nav>
        <div className="admin-group">
          <div className="admin-group-title">공개 사이트</div>
          <Link href="/" target="_blank">
            사이트 보기
          </Link>
        </div>
        {showSiteWork ? (
          <>
            <div className="admin-group">
              <div className="admin-group-title">홈페이지관리</div>
              {SITE_MANAGE_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={
                    isSiteManageActive(pathname, link.href, slug)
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
                  className={
                    pathname.startsWith(link.href) ? "active" : undefined
                  }
                >
                  {link.label}
                </Link>
              ))}
            </div>
            <div className="admin-group">
              <div className="admin-group-title">업무관리</div>
              {WORK_MANAGE_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={
                    pathname.startsWith(link.href) ? "active" : undefined
                  }
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </>
        ) : null}
        {showMgmt ? (
          <div className="admin-group">
            <div className="admin-group-title">경영관리</div>
            {MGMT_MANAGE_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={
                  pathname.startsWith(link.href) ? "active" : undefined
                }
              >
                {link.label}
              </Link>
            ))}
          </div>
        ) : null}
        {showSystem ? (
          <div className="admin-group">
            <div className="admin-group-title">시스템관리</div>
            <Link
              href={SYSTEM_HOME_HREF}
              className={
                pathname === SYSTEM_HOME_HREF ? "active" : undefined
              }
            >
              시스템관리 홈
            </Link>
            <div className="admin-subgroup-title">사용설명서</div>
            {SYSTEM_MANUAL_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={
                  pathname.startsWith(link.href) ? "active" : undefined
                }
              >
                {link.label}
              </Link>
            ))}
            <div className="admin-subgroup-title">테크니컬</div>
            {SYSTEM_TECH_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={
                  pathname.startsWith(link.href) ? "active" : undefined
                }
              >
                {link.label}
              </Link>
            ))}
            {SYSTEM_UTIL_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={
                  pathname.startsWith(link.href) ? "active" : undefined
                }
              >
                {link.label}
              </Link>
            ))}
          </div>
        ) : null}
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