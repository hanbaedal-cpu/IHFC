import Link from "next/link";
import { SystemDocPdfActions } from "@/components/admin/system/SystemDocPdfActions";
import { SYSTEM_MENU_SECTIONS } from "@/lib/system-menu";
import {
  SYSTEM_MANUAL_DOCS,
  systemManualPdfHref,
} from "@/lib/system-manuals";

function pdfForHref(href: string) {
  const slug = href.split("/").pop() || "";
  const mapped =
    slug === "manual"
      ? "technical"
      : slug === "architecture"
        ? "architecture"
        : slug === "mongodb"
          ? "mongodb"
          : slug;
  return SYSTEM_MANUAL_DOCS.find((d) => d.slug === mapped) ?? null;
}

export default function SystemAdminHomePage() {
  return (
    <div className="system-hub">
      <h1>시스템관리</h1>
      <p className="admin-gallery-lead">
        사용설명서, 테크니컬 문서, 방문 통계를 확인합니다. 설명서는 PDF로
        바로보기·다운로드할 수 있습니다. (PDF는 A4 가로, 좌측 화면·우측 설명)
      </p>
      {SYSTEM_MENU_SECTIONS.map((section) => (
        <section key={section.key} className="system-hub-section">
          <h2>{section.title}</h2>
          <ul className="system-hub-cards">
            {section.links.map((link) => {
              const doc = pdfForHref(link.href);
              return (
                <li key={link.href} className="system-hub-card">
                  <Link href={link.href} className="system-hub-card-main">
                    <span className="system-hub-thumb">
                      {doc ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={doc.imageSrc} alt="" />
                      ) : (
                        <span className="system-hub-thumb-fallback" aria-hidden>
                          방문
                        </span>
                      )}
                    </span>
                    <span className="system-hub-card-label">{link.label}</span>
                  </Link>
                  {doc ? (
                    <SystemDocPdfActions
                      pdfHref={systemManualPdfHref(doc)}
                      title={doc.title}
                    />
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
