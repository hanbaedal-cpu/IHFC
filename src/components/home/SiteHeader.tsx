"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LanguageSwitcher } from "@/components/home/LanguageSwitcher";
import type { Locale } from "@/lib/i18n/types";
import { SiteManageMenuPanel } from "@/components/home/SiteManageMenuPanel";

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
  brandHref = "/",
  locale = "ko",
  navItems,
  labels,
}: {
  siteName: string;
  activePath?: string;
  brandHref?: string;
  locale?: Locale;
  navItems: NavItem[];
  labels: {
    sitemap: string;
    siteManage: string;
    workManage: string;
    login: string;
    logout: string;
    menu: string;
    brandHome: string;
    mainNav: string;
  };
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [staff, setStaff] = useState(false);
  const [siteManageOpen, setSiteManageOpen] = useState(false);
  const [mobileSiteManageOpen, setMobileSiteManageOpen] = useState(false);
  const siteManageRef = useRef<HTMLDivElement>(null);
  const siteManageCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );

  function clearSiteManageCloseTimer() {
    if (siteManageCloseTimer.current) {
      clearTimeout(siteManageCloseTimer.current);
      siteManageCloseTimer.current = null;
    }
  }

  function openSiteManage() {
    clearSiteManageCloseTimer();
    setSiteManageOpen(true);
  }

  function scheduleCloseSiteManage() {
    clearSiteManageCloseTimer();
    siteManageCloseTimer.current = setTimeout(() => {
      setSiteManageOpen(false);
      siteManageCloseTimer.current = null;
    }, 140);
  }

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
    setSiteManageOpen(false);
    setMobileSiteManageOpen(false);
    router.refresh();
  }

  useEffect(() => {
    return () => clearSiteManageCloseTimer();
  }, []);

  useEffect(() => {
    if (!siteManageOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setSiteManageOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [siteManageOpen]);

  useEffect(() => {
    if (!siteManageOpen) return;
    function onPointerDown(e: MouseEvent) {
      if (!siteManageRef.current?.contains(e.target as Node)) {
        setSiteManageOpen(false);
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [siteManageOpen]);

  /* 모바일 전체 메뉴만 body 스크롤 잠금 (데스크톱 소메뉴는 호버로 유지) */
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <header
      className={`rd-header-wrap${open || siteManageOpen ? " rd-header-wrap--menu-open" : ""}`}
    >
      <div
        className={`rd-header${siteManageOpen ? " rd-header--staff-open" : ""}`}
      >
        <div className="site-container site-container--header">
        <div className="rd-nav">
          <Link
            href={brandHref}
            className="rd-brand"
            aria-label={`${siteName} ${labels.brandHome}`}
          >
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

          <nav className="rd-links" aria-label={labels.mainNav}>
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
                  <div
                    ref={siteManageRef}
                    className={`rd-staff-dropdown${siteManageOpen ? " is-open" : ""}`}
                    onMouseEnter={openSiteManage}
                    onMouseLeave={scheduleCloseSiteManage}
                    onBlur={(e) => {
                      /* 키보드 포커스가 드롭다운 밖으로 나가면 닫기 */
                      if (
                        !e.currentTarget.contains(
                          e.relatedTarget as Node | null
                        )
                      ) {
                        setSiteManageOpen(false);
                      }
                    }}
                  >
                    <button
                      type="button"
                      className="rd-staff-link rd-staff-dropdown-trigger"
                      aria-haspopup="menu"
                      aria-expanded={siteManageOpen}
                      onFocus={openSiteManage}
                      onClick={(e) => {
                        e.preventDefault();
                        clearSiteManageCloseTimer();
                        setSiteManageOpen((v) => !v);
                      }}
                    >
                      {labels.siteManage}
                      <span className="rd-staff-dropdown-caret" aria-hidden>
                        ▾
                      </span>
                    </button>
                    <div
                      className="rd-staff-dropdown-menu"
                      role="menu"
                      aria-label={labels.siteManage}
                      onMouseEnter={openSiteManage}
                    >
                      <SiteManageMenuPanel
                        onNavigate={() => setSiteManageOpen(false)}
                      />
                    </div>
                  </div>
                  <Link
                    href="/admin/consultations"
                    className="rd-staff-link"
                  >
                    {labels.workManage}
                  </Link>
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
                  aria-label={labels.logout}
                  title={labels.logout}
                >
                  <LogoutIcon />
                </button>
              ) : (
                <Link
                  href="/admin/login"
                  className="rd-auth-icon"
                  aria-label={labels.login}
                  title={labels.login}
                >
                  <LoginIcon />
                </Link>
              )}
            </div>
            <button
              className="rd-menu-btn"
              type="button"
              aria-label={labels.menu}
              onClick={() => setOpen((v) => !v)}
            >
              ☰
            </button>
          </div>
        </div>

        {open && (
          <div className="rd-mobile" role="dialog" aria-modal="true">
            {navItems.map((item) => (
              <Link key={item.href} href={item.href} onClick={() => setOpen(false)}>
                {item.label}
              </Link>
            ))}
            {staff && (
              <div className="rd-mobile-staff-block">
                <button
                  type="button"
                  className="rd-staff-link rd-mobile-staff-toggle"
                  aria-expanded={mobileSiteManageOpen}
                  onClick={() => setMobileSiteManageOpen((v) => !v)}
                >
                  {labels.siteManage}
                  <span aria-hidden>{mobileSiteManageOpen ? " ▴" : " ▾"}</span>
                </button>
                {mobileSiteManageOpen && (
                  <SiteManageMenuPanel
                    className="rd-mobile-staff-panel"
                    onNavigate={() => {
                      setOpen(false);
                      setMobileSiteManageOpen(false);
                    }}
                  />
                )}
                <Link
                  href="/admin/consultations"
                  className="rd-staff-link"
                  onClick={() => {
                    setOpen(false);
                    setMobileSiteManageOpen(false);
                  }}
                >
                  {labels.workManage}
                </Link>
              </div>
            )}
            <Link href="/sitemap" onClick={() => setOpen(false)}>
              {labels.sitemap}
            </Link>
            {staff ? (
              <button type="button" className="rd-auth-icon" onClick={logout}>
                <LogoutIcon />
                <span>{labels.logout}</span>
              </button>
            ) : (
              <Link
                href="/admin/login"
                className="rd-auth-icon"
                onClick={() => setOpen(false)}
              >
                <LoginIcon />
                <span>{labels.login}</span>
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
