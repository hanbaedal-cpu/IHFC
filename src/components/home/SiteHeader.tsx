"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { LanguageSwitcher } from "@/components/home/LanguageSwitcher";
import type { Locale } from "@/lib/i18n/types";
import { SiteManageMenuPanel } from "@/components/home/SiteManageMenuPanel";
import { WorkManageMenuPanel } from "@/components/home/WorkManageMenuPanel";
import { MgmtManageMenuPanel } from "@/components/home/MgmtManageMenuPanel";
import { SystemManageMenuPanel } from "@/components/home/SystemManageMenuPanel";
import {
  canAccessMgmt,
  canAccessSiteWork,
  canAccessSystem,
  isBasicRole,
} from "@/lib/auth-roles";

type NavItem = { href: string; label: string };
type StaffMenu = "site" | "work" | "mgmt" | "system";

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

function PhoneIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path
        fill="currentColor"
        d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1.1-.2 1.2.4 2.5.6 3.8.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.6 21 3 13.4 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.6.6 3.8.1.4 0 .8-.3 1.1l-2.2 2.9z"
      />
    </svg>
  );
}

export function SiteHeader({
  siteName,
  activePath = "",
  brandHref = "/",
  locale = "ko",
  phone = "032-500-0444",
  notice = "",
  navItems,
  labels,
}: {
  siteName: string;
  activePath?: string;
  brandHref?: string;
  locale?: Locale;
  phone?: string;
  notice?: string;
  navItems: NavItem[];
  labels: {
    sitemap: string;
    siteManage: string;
    workManage: string;
    mgmtManage: string;
    systemManage: string;
    login: string;
    logout: string;
    menu: string;
    brandHome: string;
    mainNav: string;
    consult24: string;
  };
}) {
  const tel = phone.replace(/\D/g, "");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [staff, setStaff] = useState(false);
  const [canSiteWork, setCanSiteWork] = useState(false);
  const [canMgmt, setCanMgmt] = useState(false);
  const [canSystem, setCanSystem] = useState(false);
  const [hideConsultCta, setHideConsultCta] = useState(false);
  /** 데스크톱 소메뉴: 한 번에 하나만 열림 */
  const [openMenu, setOpenMenu] = useState<StaffMenu | null>(null);
  const [mobileOpenMenu, setMobileOpenMenu] = useState<StaffMenu | null>(null);
  const staffUtilsRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const siteManageOpen = openMenu === "site";
  const workManageOpen = openMenu === "work";
  const mgmtManageOpen = openMenu === "mgmt";
  const systemManageOpen = openMenu === "system";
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
    fetch("/api/auth/me", { credentials: "include" })
      .then((r) => r.json())
      .then((data) => {
        const role = data?.session?.role;
        setCanSiteWork(canAccessSiteWork(role));
        setCanMgmt(canAccessMgmt(role));
        setCanSystem(canAccessSystem(role));
        setHideConsultCta(isBasicRole(role));
        setStaff(canAccessSiteWork(role) || canAccessMgmt(role) || canAccessSystem(role));
      })
      .catch(() => {
        setStaff(false);
        setCanSiteWork(false);
        setCanMgmt(false);
        setCanSystem(false);
        setHideConsultCta(false);
      });
  }, []);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    setStaff(false);
    setCanSiteWork(false);
    setCanMgmt(false);
    setCanSystem(false);
    setHideConsultCta(false);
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

  /* 모바일 전체 메뉴 열릴 때만 스크롤 잠금 (닫히면 반드시 해제) */
  useEffect(() => {
    const root = document.documentElement;
    if (!open) {
      root.classList.remove("rd-scroll-lock");
      return;
    }
    root.classList.add("rd-scroll-lock");
    return () => {
      root.classList.remove("rd-scroll-lock");
    };
  }, [open]);

  useEffect(() => {
    return () => {
      document.documentElement.classList.remove("rd-scroll-lock");
    };
  }, []);

  const desktopStaffMenus = useMemo(() => {
    const menus: {
      menu: StaffMenu;
      label: string;
      isOpen: boolean;
      panel: ReactNode;
    }[] = [];
    if (canSiteWork) {
      menus.push(
        {
          menu: "site",
          label: labels.siteManage,
          isOpen: siteManageOpen,
          panel: (
            <SiteManageMenuPanel onNavigate={() => setOpenMenu(null)} />
          ),
        },
        {
          menu: "work",
          label: labels.workManage,
          isOpen: workManageOpen,
          panel: (
            <WorkManageMenuPanel onNavigate={() => setOpenMenu(null)} />
          ),
        }
      );
    }
    if (canMgmt) {
      menus.push({
        menu: "mgmt",
        label: labels.mgmtManage,
        isOpen: mgmtManageOpen,
        panel: <MgmtManageMenuPanel onNavigate={() => setOpenMenu(null)} />,
      });
    }
    if (canSystem) {
      menus.push({
        menu: "system",
        label: labels.systemManage,
        isOpen: systemManageOpen,
        panel: (
          <SystemManageMenuPanel onNavigate={() => setOpenMenu(null)} />
        ),
      });
    }
    return menus;
  }, [
    canMgmt,
    canSiteWork,
    canSystem,
    labels.mgmtManage,
    labels.siteManage,
    labels.systemManage,
    labels.workManage,
    mgmtManageOpen,
    siteManageOpen,
    systemManageOpen,
    workManageOpen,
  ]);

  const mobileStaffMenus = useMemo(() => {
    const menus: { menu: StaffMenu; label: string }[] = [];
    if (canSiteWork) {
      menus.push(
        { menu: "site", label: labels.siteManage },
        { menu: "work", label: labels.workManage }
      );
    }
    if (canMgmt) {
      menus.push({ menu: "mgmt", label: labels.mgmtManage });
    }
    if (canSystem) {
      menus.push({ menu: "system", label: labels.systemManage });
    }
    return menus;
  }, [
    canMgmt,
    canSiteWork,
    canSystem,
    labels.mgmtManage,
    labels.siteManage,
    labels.systemManage,
    labels.workManage,
  ]);

  return (
    <header
      className={`rd-header-wrap${open || anyMenuOpen ? " rd-header-wrap--menu-open" : ""}`}
    >
      <div className="rd-header-stack">
      {notice ? (
        <div className="rd-banner" role="note">
          <p className="rd-banner-text">{notice}</p>
        </div>
      ) : null}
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
              src="/images/logo-mark.png"
              alt=""
              className="rd-brand-mark"
              width={48}
              height={48}
              fetchPriority="high"
            />
            <span className="rd-brand-text">
              <span className="rd-brand-en">
                KCOMWEL INCHEON HOSPITAL FUNERAL CENTER
              </span>
              <span className="rd-brand-ko">{siteName}</span>
            </span>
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
                  {desktopStaffMenus.map(({ menu, label, isOpen, panel }) => (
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
            {!hideConsultCta ? (
              <a className="rd-header-cta" href={`tel:${tel}`}>
                <PhoneIcon />
                <span>{labels.consult24}</span>
              </a>
            ) : null}
            {staff ? (
              <button
                type="button"
                className="rd-auth-icon rd-login-mobile"
                onClick={logout}
                aria-label={labels.logout}
                title={labels.logout}
              >
                <LogoutIcon />
              </button>
            ) : (
              <Link
                href="/admin/login"
                className="rd-auth-icon rd-login-mobile"
                aria-label={labels.login}
                title={labels.login}
              >
                <LoginIcon />
              </Link>
            )}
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
                {mobileStaffMenus.map(({ menu, label }) => {
                  const isOpen = mobileOpenMenu === menu;
                  const closeAll = () => {
                    setOpen(false);
                    setMobileOpenMenu(null);
                  };
                  const panel =
                    menu === "site" ? (
                      <SiteManageMenuPanel
                        className="rd-mobile-staff-panel"
                        onNavigate={closeAll}
                      />
                    ) : menu === "work" ? (
                      <WorkManageMenuPanel
                        className="rd-mobile-staff-panel"
                        onNavigate={closeAll}
                      />
                    ) : menu === "mgmt" ? (
                      <MgmtManageMenuPanel
                        className="rd-mobile-staff-panel"
                        onNavigate={closeAll}
                      />
                    ) : (
                      <SystemManageMenuPanel
                        className="rd-mobile-staff-panel"
                        onNavigate={closeAll}
                      />
                    );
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
                      {isOpen && panel}
                    </div>
                  );
                })}
              </div>
            )}
            {!hideConsultCta ? (
              <a
                className="rd-header-cta rd-header-cta--mobile"
                href={`tel:${tel}`}
                onClick={() => setOpen(false)}
              >
                <PhoneIcon />
                <span>{labels.consult24}</span>
              </a>
            ) : null}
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
      </div>
    </header>
  );
}
