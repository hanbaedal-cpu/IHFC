"use client";

import Link from "next/link";
import { SYSTEM_MENU_SECTIONS, SYSTEM_HOME_HREF } from "@/lib/system-menu";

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
        <li>
          <Link
            href={SYSTEM_HOME_HREF}
            className="rd-staff-manage-link rd-staff-manage-link--strong"
            scroll={false}
            onClick={() => onNavigate?.()}
          >
            시스템관리 홈
          </Link>
        </li>
      </ul>
      {SYSTEM_MENU_SECTIONS.map((section) => (
        <div key={section.key} className="rd-staff-manage-section">
          <p className="rd-staff-manage-section-title">{section.title}</p>
          <ul className="rd-staff-manage-list">
            {section.links.map((item) => (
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
        </div>
      ))}
    </nav>
  );
}