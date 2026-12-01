import Link from "next/link";
import type { PublicSitemapSection } from "@/lib/public-sitemap";

const TONE: Record<string, string> = {
  homepage: "pastel-sage",
  site: "pastel-sky",
  work: "pastel-sand",
};

export function PublicSitemap({
  sections,
}: {
  sections: PublicSitemapSection[];
}) {
  return (
    <div className="cb-sitemap">
      {sections.map((section) => {
        const col = section.columns[0];
        if (!col) return null;
        const tone = TONE[section.key] || "pastel-sage";
        return (
          <article
            key={section.key}
            className={`cb-sitemap-card cb-sitemap-card--${tone}`}
            data-key={section.key}
          >
            <Link href={col.href} className="cb-sitemap-card-head">
              {col.title}
            </Link>
            <ul className="cb-sitemap-card-list">
              {col.children.map((child) => (
                <li key={`${section.key}-${child.href}-${child.label}`}>
                  <Link href={child.href}>{child.label}</Link>
                </li>
              ))}
            </ul>
          </article>
        );
      })}
    </div>
  );
}