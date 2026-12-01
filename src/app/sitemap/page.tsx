import Link from "next/link";
import { connectDB } from "@/lib/mongodb";
import { getSiteSettings } from "@/models/SiteSettings";
import { PublicShell } from "@/components/home/PublicShell";
import { SiteFooter } from "@/components/home/SiteFooter";
import { getLocale } from "@/lib/i18n/locale";
import { t } from "@/lib/i18n/dictionaries";
import { localizeSettings } from "@/lib/i18n/content";
import { SitemapVisualLinks } from "@/components/admin/SitemapVisualLinks";
import { SITEMAP_CARDS } from "@/lib/sitemap";

export const dynamic = "force-dynamic";

export default async function SitemapPage() {
  await connectDB();
  const locale = await getLocale();
  const settings = await localizeSettings(await getSiteSettings(), locale);

  return (
    <main>
      <PublicShell settings={settings} activePath="/sitemap" locale={locale}>
        <section className="section sitemap-section">
          <div className="container">
            <div className="section-label">SITEMAP</div>
            <h1
              style={{
                fontFamily: "var(--font-display), serif",
                color: "var(--green-900)",
                marginBottom: "0.35rem",
              }}
            >
              {t(locale, "sitemap.title")}
            </h1>
            <p className="section-lead" style={{ marginBottom: "1rem" }}>
              {t(locale, "sitemap.lead")}
            </p>

            <div className="admin-sitemap-cards public-sitemap-cards">
              {SITEMAP_CARDS.map((card) => (
                <article
                  key={card.key}
                  className={`admin-sitemap-card admin-sitemap-card-${card.accent}`}
                >
                  <header>
                    <h2>{card.title}</h2>
                    <p>{card.desc}</p>
                  </header>
                  {card.visual ? (
                    <SitemapVisualLinks
                      links={card.links}
                      openPublic={card.key === "homepage"}
                    />
                  ) : (
                    <ul>
                      {card.links.map((link) => (
                        <li key={link.href}>
                          <Link href={link.href}>
                            <span>{link.label}</span>
                            <span aria-hidden>→</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              ))}
            </div>
          </div>
        </section>
        <SiteFooter
          siteName={settings.siteName}
          address={settings.address || ""}
          phone={settings.phone || "032-500-0444"}
          locale={locale}
        />
      </PublicShell>
    </main>
  );
}
