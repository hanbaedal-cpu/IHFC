"use client";

import Link from "next/link";
import { buildSiteManageLinks } from "@/lib/site-menu";

const SITE_MANAGE_ITEMS = buildSiteManageLinks();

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
        {SITE_MANAGE_ITEMS.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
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