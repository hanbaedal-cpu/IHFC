import { connectDB } from "@/lib/mongodb";
import { getSiteSettings } from "@/models/SiteSettings";
import { PublicShell } from "@/components/home/PublicShell";
import { PublicSitemap } from "@/components/home/PublicSitemap";
import { buildPublicSitemapSections } from "@/lib/public-sitemap";
import { getLocale } from "@/lib/i18n/locale";
import { loadSiteSettingsForLocale } from "@/lib/i18n/load-content";
import { t } from "@/lib/i18n/dictionaries";
import { getSession } from "@/lib/auth";
import {
  canAccessMgmt,
  canAccessSiteWork,
  canAccessSystem,
} from "@/lib/auth-roles";

export const dynamic = "force-dynamic";

export default async function SitemapPage() {
  await connectDB();
  const locale = await getLocale();
  const [settings, session] = await Promise.all([
    loadSiteSettingsForLocale(locale),
    getSession().catch(() => null),
  ]);
  const role = session?.role;
  const includeStaff = canAccessSiteWork(role);
  const includeMgmt = canAccessMgmt(role);
  const includeSystem = canAccessSystem(role);

  const sections = buildPublicSitemapSections({
    locale,
    includeStaff,
    includeMgmt,
    includeSystem,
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