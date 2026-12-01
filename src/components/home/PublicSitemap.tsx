import Link from "next/link";
import type { PublicSitemapSection } from "@/lib/public-sitemap";

export function PublicSitemap({
  sections,
}: {
  sections: PublicSitemapSection[];
}) {
  return (
    <div className="cb-sitemap">
      {sections.map((section) => (
        <section key={section.key} className="cb-sitemap-section">
          <h2 className="cb-sitemap-section-title">{section.title}</h2>
          <div className="cb-sitemap-columns">
            {section.columns.map((col) => (
              <article key={col.key} className="cb-sitemap-card">
                <Link href={col.href} className="cb-sitemap-card-head">
                  {col.title}
                </Link>
                <ul className="cb-sitemap-card-list">
                  {col.children.map((child) => (
                    <li key={`${col.key}-${child.href}-${child.label}`}>
                      <Link href={child.href}>{child.label}</Link>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}