"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LanguageSwitcher } from "@/components/home/LanguageSwitcher";
import type { Locale } from "@/lib/i18n/types";
import { SiteManageMenuPanel } from "@/components/home/SiteManageMenuPanel";
import { WorkManageMenuPanel } from "@/components/home/WorkManageMenuPanel";

type NavItem = { href: string; label: string };
type StaffMenu = "site" | "work";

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
  /** 데스크톱 소메뉴: 한 번에 하나만 열림 */
  const [openMenu, setOpenMenu] = useState<StaffMenu | null>(null);
  const [mobileOpenMenu, setMobileOpenMenu] = useState<StaffMenu | null>(null);
  const staffUtilsRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const siteManageOpen = openMenu === "site";
  const workManageOpen = openMenu === "work";
  const anyMenuOpen = openMenu !== null;

  function clearCloseTimer() {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  }

  function openStaffMenu(menu: StaffMenu) {
    clearCloseTimer();
    setOpenMenu(menu);
  }

  function scheduleCloseStaffMenu(menu: StaffMenu) {
    clearCloseTimer();
    closeTimer.current = setTimeout(() => {
      setOpenMenu((cur) => (cur === menu ? null : cur));
      closeTimer.current = null;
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
    setOpenMenu(null);
    setMobileOpenMenu(null);
    router.refresh();
  }

  useEffect(() => {
    return () => clearCloseTimer();
  }, []);

  useEffect(() => {
    if (!anyMenuOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpenMenu(null);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [anyMenuOpen]);

  useEffect(() => {
    if (!anyMenuOpen) return;
    function onPointerDown(e: MouseEvent) {
      if (!staffUtilsRef.current?.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [anyMenuOpen]);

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
      className={`rd-header-wrap${open || anyMenuOpen ? " rd-header-wrap--menu-open" : ""}`}
    >
      <div
        className={`rd-header${anyMenuOpen ? " rd-header--staff-open" : ""}`}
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
                <div className="rd-staff-utils" ref={staffUtilsRef}>
                  {(
                    [
                      {
                        menu: "site",
                        label: labels.siteManage,
                        isOpen: siteManageOpen,
                        panel: (
                          <SiteManageMenuPanel
                            onNavigate={() => setOpenMenu(null)}
                          />
                        ),
                      },
                      {
                        menu: "work",
                        label: labels.workManage,
                        isOpen: workManageOpen,
                        panel: (
                          <WorkManageMenuPanel
                            onNavigate={() => setOpenMenu(null)}
                          />
                        ),
                      },
                    ] as const
                  ).map(({ menu, label, isOpen, panel }) => (
                    <div
                      key={menu}
                      className={`rd-staff-dropdown${isOpen ? " is-open" : ""}`}
                      onMouseEnter={() => openStaffMenu(menu)}
                      onMouseLeave={() => scheduleCloseStaffMenu(menu)}
                      onBlur={(e) => {
                        /* 키보드 포커스가 드롭다운 밖으로 나가면 닫기 */
                        if (
                          !e.currentTarget.contains(
                            e.relatedTarget as Node | null
                          )
                        ) {
                          setOpenMenu((cur) => (cur === menu ? null : cur));
                        }
                      }}
                    >
                      <button
                        type="button"
                        className="rd-staff-link rd-staff-dropdown-trigger"
                        aria-haspopup="menu"
                        aria-expanded={isOpen}
                        onFocus={() => openStaffMenu(menu)}
                        onClick={(e) => {
                          e.preventDefault();
                          clearCloseTimer();
                          setOpenMenu((cur) => (cur === menu ? null : menu));
                        }}
                      >
                        {label}
                        <span className="rd-staff-dropdown-caret" aria-hidden>
                          ▾
                        </span>
                      </button>
                      <div
                        className="rd-staff-dropdown-menu"
                        role="menu"
                        aria-label={label}
                        onMouseEnter={() => openStaffMenu(menu)}
                      >
                        {panel}
                      </div>
                    </div>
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
                {(
                  [
                    { menu: "site", label: labels.siteManage },
                    { menu: "work", label: labels.workManage },
                  ] as const
                ).map(({ menu, label }) => {
                  const isOpen = mobileOpenMenu === menu;
                  const closeAll = () => {
                    setOpen(false);
                    setMobileOpenMenu(null);
                  };
                  return (
                    <div key={menu}>
                      <button
                        type="button"
                        className="rd-staff-link rd-mobile-staff-toggle"
                        aria-expanded={isOpen}
                        onClick={() =>
                          setMobileOpenMenu((cur) => (cur === menu ? null : menu))
                        }
                      >
                        {label}
                        <span aria-hidden>{isOpen ? " ▴" : " ▾"}</span>
                      </button>
                      {isOpen &&
                        (menu === "site" ? (
                          <SiteManageMenuPanel
                            className="rd-mobile-staff-panel"
                            onNavigate={closeAll}
                          />
                        ) : (
                          <WorkManageMenuPanel
                            className="rd-mobile-staff-panel"
                            onNavigate={closeAll}
                          />
                        ))}
                    </div>
                  );
                })}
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
