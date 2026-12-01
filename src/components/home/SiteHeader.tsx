"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n/types";

const LanguageSwitcher = dynamic(
  () =>
    import("@/components/home/LanguageSwitcher").then((m) => ({
      default: m.LanguageSwitcher,
    })),
  {
    ssr: false,
    loading: () => (
      <div className="lang-switcher lang-switcher-skeleton" aria-hidden />
    ),
  }
);

type NavItem = { href: string; label: string };

function LoginIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 12a4.5 4.5 0 1 0-4.5-4.5A4.5 4.5 0 0 0 12 12Zm0 2.25c-3.6 0-6.75 1.8-6.75 4.05V20a1 1 0 0 0 1 1h11.5a1 1 0 0 0 1-1v-1.7c0-2.25-3.15-4.05-6.75-4.05Z"
      />
    </svg>
  );
}

function LogoutIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        fill="currentColor"
        d="M10 4a1 1 0 0 0-1 1v3.25a1 1 0 1 0 2 0V6h7v12h-7v-2.25a1 1 0 1 0-2 0V19a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1h-9Zm-1.3 8H4.7a1 1 0 0 0 0 2h4a1 1 0 1 0 0-2Zm3.45-.7a1 1 0 0 0-1.4 1.4l1.3 1.3-1.3 1.3a1 1 0 1 0 1.4 1.4l2-2a1 1 0 0 0 0-1.4l-2-2Z"
      />
    </svg>
  );
}

export function SiteHeader({
  siteName,
  activePath = "",
  locale = "ko",
  navItems,
  labels,
}: {
  siteName: string;
  activePath?: string;
  locale?: Locale;
  navItems: NavItem[];
  labels: {
    sitemap: string;
    siteManage: string;
    workManage: string;
  };
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [staff, setStaff] = useState(false);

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

  const staffMenus = [
    { href: "/admin#site-manage", label: labels.siteManage },
    { href: "/admin#work-manage", label: labels.workManage },
  ];

  return (
    <header className="rd-header-wrap">
      <div className="rd-header">
        <div className="site-container site-container--header">
        <div className="rd-nav">
          <Link href="/" className="rd-brand" aria-label={`${siteName} 홈으로 이동`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/header-logo.png"
              alt={siteName}
              className="rd-brand-logo"
              width={260}
              height={40}
              fetchPriority="high"
            />
          </Link>

          <nav className="rd-links" aria-label="주요 메뉴">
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
            <div className="rd-header-utils">
              {staff && (
                <div className="rd-staff-utils">
                  {staffMenus.map((item) => (
                    <Link key={item.href} href={item.href} className="rd-staff-link">
                      {item.label}
                    </Link>
                  ))}
                </div>
              )}
              <LanguageSwitcher locale={locale} />
              <Link href="/sitemap" className="rd-util-link">
                {labels.sitemap}
              </Link>
              {staff ? (
                <button
                  type="button"
                  className="rd-auth-icon"
                  onClick={logout}
                  aria-label="로그아웃"
                  title="로그아웃"
                >
                  <LogoutIcon />
                </button>
              ) : (
                <Link
                  href="/admin/login"
                  className="rd-auth-icon"
                  aria-label="로그인"
                  title="로그인"
                >
                  <LoginIcon />
                </Link>
              )}
            </div>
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
            {staff &&
              staffMenus.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="rd-staff-link"
                  onClick={() => setOpen(false)}
                >
                  {item.label}
                </Link>
              ))}
            <Link href="/sitemap" onClick={() => setOpen(false)}>
              {labels.sitemap}
            </Link>
            {staff ? (
              <button type="button" className="rd-auth-icon" onClick={logout}>
                <LogoutIcon />
                <span>로그아웃</span>
              </button>
            ) : (
              <Link
                href="/admin/login"
                className="rd-auth-icon"
                onClick={() => setOpen(false)}
              >
                <LoginIcon />
                <span>로그인</span>
              </Link>
            )}
            <div className="mobile-lang">
              <LanguageSwitcher locale={locale} />
            </div>
          </div>
        )}
        </div>
      </div>
    </header>
  );
}
