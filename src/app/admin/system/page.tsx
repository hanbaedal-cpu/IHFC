import Link from "next/link";
import { SYSTEM_MENU_SECTIONS } from "@/lib/system-menu";

export default function SystemAdminHomePage() {
  return (
    <div className="system-hub">
      <h1>시스템관리</h1>
      <p className="admin-gallery-lead">
        사용설명서, 테크니컬 문서, 방문 통계를 확인합니다.
      </p>
      {SYSTEM_MENU_SECTIONS.map((section) => (
        <section key={section.key} className="system-hub-section">
          <h2>{section.title}</h2>
          <ul className="system-hub-links">
            {section.links.map((link) => (
              <li key={link.href}>
                <Link href={link.href}>{link.label}</Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}