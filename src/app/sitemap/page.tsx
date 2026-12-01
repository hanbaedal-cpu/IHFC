import { connectDB } from "@/lib/mongodb";
import { getSiteSettings } from "@/models/SiteSettings";
import { PublicShell } from "@/components/home/PublicShell";
import { PublicSitemap } from "@/components/home/PublicSitemap";
import { buildPublicSitemapSections } from "@/lib/public-sitemap";
import { getLocale } from "@/lib/i18n/locale";
import { localizeSettings } from "@/lib/i18n/content";
import { t } from "@/lib/i18n/dictionaries";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function SitemapPage() {
  await connectDB();
  const locale = await getLocale();
  const [settings, session] = await Promise.all([
    localizeSettings(await getSiteSettings(), locale),
    getSession().catch(() => null),
  ]);
  const staff =
    session?.role === "admin" ||
    session?.role === "staff" ||
    session?.role === "supervisor";

  const sections = buildPublicSitemapSections({
    locale,
    includeStaff: !!staff,
  });

  return (
    <main className="cb-sitemap-main">
      <PublicShell settings={settings} activePath="/sitemap" locale={locale}>
        <section className="cb-sitemap-page">
          <div className="site-container cb-sitemap-page-inner">
            <h1 className="cb-sitemap-page-title">{t(locale, "sitemap.title")}</h1>
            <PublicSitemap sections={sections} />
          </div>
        </section>
      </PublicShell>
    </main>
  );
}