"use client";

import Link from "next/link";
import { MGMT_MANAGE_LINKS } from "@/lib/mgmt-menu";

/** 경영관리 소메뉴 — 사이트맵(경영관리)과 같은 MGMT_MANAGE_LINKS를 사용 */
export function MgmtManageMenuPanel({
  onNavigate,
  className = "",
}: {
  onNavigate?: () => void;
  className?: string;
}) {
  return (
    <nav
      className={`rd-staff-manage-panel ${className}`.trim()}
      aria-label="경영관리 메뉴"
    >
      <ul className="rd-staff-manage-list">
        {MGMT_MANAGE_LINKS.map((item) => (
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
