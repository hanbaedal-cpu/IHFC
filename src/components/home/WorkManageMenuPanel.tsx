"use client";

import Link from "next/link";
import { WORK_MANAGE_LINKS } from "@/lib/work-menu";

/** 업무관리 소메뉴 — 사이트맵(업무관리)과 같은 WORK_MANAGE_LINKS를 사용 */
export function WorkManageMenuPanel({
  onNavigate,
  className = "",
}: {
  onNavigate?: () => void;
  className?: string;
}) {
  return (
    <nav
      className={`rd-staff-manage-panel ${className}`.trim()}
      aria-label="업무관리 메뉴"
    >
      <ul className="rd-staff-manage-list">
        {WORK_MANAGE_LINKS.map((item) => (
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
