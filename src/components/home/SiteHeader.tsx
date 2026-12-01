"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LanguageSwitcher } from "@/components/home/LanguageSwitcher";
import type { Locale } from "@/lib/i18n/types";

type NavItem = { href: string; label: string };

export function SiteHeader({
  siteName,
  phone = "032-500-0444",
  activePath = "",
  locale = "ko",
  navItems,
  labels,
  notice,
}: {
  siteName: string;
  phone?: string;
  activePath?: string;
  locale?: Locale;
  navItems: NavItem[];
  labels: {
    sitemap: string;
    consult24: string;
  };
  notice?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [staff, setStaff] = useState(false);
  const tel = phone.replace(/\D/g, "");

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => {
        const role = data?.session?.role;
        setStaff(role === "admin" || role === "staff" || role === "supervisor");
      })
      .catch(() => setStaff(false));
  }, []);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setStaff(false);
    setOpen(false);
    router.refresh();
  }

  return (
    <header className="rd-header-wrap">
      <div className="rd-utility">
        <div className="rd-utility-inner">
          <p className="rd-utility-notice">
            {notice ||
              "근로복지공단 인천병원 장례식장은 24시간 상담 및 고인 이송을 지원합니다."}
          </p>
          <div className="rd-utility-right">
            <LanguageSwitcher locale={locale} />
            <div className="rd-utility-links">
              <Link href="/sitemap">{labels.sitemap}</Link>
              {staff ? (
                <button
                  type="button"
                  className="rd-auth-icon"
                  onClick={logout}
                  aria-label="로그아웃"
                  title="로그아웃"
                >
                  🚪
                </button>
              ) : (
                <Link
                  href="/admin/login"
                  className="rd-auth-icon"
                  aria-label="로그인"
                  title="로그인"
                >
                  🔑
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="rd-header">
        <div className="rd-nav">
          <Link href="/" className="rd-brand" aria-label={`${siteName} 홈으로 이동`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/header-logo.png"
              alt={siteName}
              className="rd-brand-logo"
            />
          </Link>

          <nav className="rd-links">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={activePath === item.href ? "active" : undefined}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="rd-nav-actions">
            <a className="rd-header-cta" href={`tel:${tel}`}>
              ☎ {labels.consult24}
            </a>
            <button
              className="rd-menu-btn"
              type="button"
              aria-label="메뉴"
              onClick={() => setOpen((v) => !v)}
            >
              ☰
            </button>
          </div>
        </div>

        {open && (
          <div className="rd-mobile">
            {navItems.map((item) => (
              <Link key={item.href} href={item.href} onClick={() => setOpen(false)}>
                {item.label}
              </Link>
            ))}
            <Link href="/sitemap" onClick={() => setOpen(false)}>
              {labels.sitemap}
            </Link>
            {staff ? (
              <button type="button" className="rd-auth-icon" onClick={logout}>
                🚪 로그아웃
              </button>
            ) : (
              <Link href="/admin/login" onClick={() => setOpen(false)}>
                🔑 로그인
              </Link>
            )}
            <div className="mobile-lang">
              <LanguageSwitcher locale={locale} />
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
