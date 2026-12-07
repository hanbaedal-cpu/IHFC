"use client";

import Link from "next/link";
import {
  SYSTEM_HOME_HREF,
  SYSTEM_MANUAL_LINKS,
  SYSTEM_TECH_LINKS,
  SYSTEM_UTIL_LINKS,
} from "@/lib/system-menu";

/** 홈페이지·업무·경영관리와 동일: 플랫 링크 목록 */
const SYSTEM_MANAGE_ITEMS = [
  { href: SYSTEM_HOME_HREF, label: "시스템관리 홈" },
  ...SYSTEM_MANUAL_LINKS,
  ...SYSTEM_TECH_LINKS,
  ...SYSTEM_UTIL_LINKS,
];

export function SystemManageMenuPanel({
  onNavigate,
  className = "",
}: {
  onNavigate?: () => void;
  className?: string;
}) {
  return (
    <nav
      className={`rd-staff-manage-panel ${className}`.trim()}
      aria-label="시스템관리 메뉴"
    >
      <ul className="rd-staff-manage-list">
        {SYSTEM_MANAGE_ITEMS.map((item) => (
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
