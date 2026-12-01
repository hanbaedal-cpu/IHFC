"use client";

import Link from "next/link";
import { SITE_PAGE_MENU } from "@/lib/site-menu";

export function SiteManageMenuPanel({
  onNavigate,
  className = "",
}: {
  onNavigate?: () => void;
  className?: string;
}) {
  return (
    <nav
      className={`rd-staff-manage-panel ${className}`.trim()}
      aria-label="홈페이지관리 메뉴"
    >
      <ul className="rd-staff-manage-list">
        {SITE_PAGE_MENU.map((item) => (
          <li key={item.key}>
            <Link
              href={item.adminHref}
              className="rd-staff-manage-link"
              scroll={false}
              onClick={() => onNavigate?.()}
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}