import { connectDB } from "@/lib/mongodb";
import {
  docToPlain,
  loadPageContentForLocale,
  loadSiteSettingsForLocale,
} from "@/lib/i18n/load-content";
import {
  pageSlotInlineStyle,
  pageTextBlockStyle,
  resolvePageImageUrl,
} from "@/lib/page-visual";
import { PublicShell } from "@/components/home/PublicShell";
import { SiteFooter } from "@/components/home/SiteFooter";
import { getSiteSettings } from "@/models/SiteSettings";
import { getLocale } from "@/lib/i18n/locale";
import { t } from "@/lib/i18n/dictionaries";

export const dynamic = "force-dynamic";

export default async function AboutPage() {
  await connectDB();
  const locale = await getLocale();
  const [settings, page] = await Promise.all([
    loadSiteSettingsForLocale(locale),
    loadPageContentForLocale("about", locale),
  ]);
  const pageRaw = docToPlain(page);
  const settingsRaw = docToPlain(await getSiteSettings());

  const title =
    page.title ||
    settings.aboutTitle ||
    "공공의료기관의 신뢰로 정직하고 투명하게 모십니다";
  const body =
    page.body ||
    settings.aboutBody ||
    "근로복지공단 인천병원 장례식장은 합리적인 요금과 투명한 운영을 원칙으로 합니다. 유가족께서 오직 고인을 추모하는 일에만 마음을 쓰실 수 있도록 모든 절차를 세심하게 돕겠습니다.";
  const aboutImage = resolvePageImageUrl(
    pageRaw as unknown as Record<string, unknown>,
    "about",
    settingsRaw as Record<string, unknown>
  );
  const pageRecord = pageRaw as unknown as Record<string, unknown>;
  const textStyle = pageTextBlockStyle(pageRecord);
  const titleStyle = pageSlotInlineStyle(pageRecord, "title");
  const bodyStyle = pageSlotInlineStyle(pageRecord, "body");

  return (
    <main>
      <PublicShell settings={settings} activePath="/about" locale={locale}>
        <section className="rd-section rd-about">
          <div className="rd-wrap rd-about-grid">
            <div className="rd-about-photo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={aboutImage} alt={settings.siteName} />
            </div>
            <div style={textStyle}>
              <p className="rd-label">{t(locale, "about.label")}</p>
              <h1 className="rd-title" style={titleStyle}>
                {title}
              </h1>
              <p className="rd-lead" style={bodyStyle}>
                {body}
              </p>
              <div className="rd-about-stats">
                <div className="rd-about-stat">
                  <strong>24h</strong>
                  <span>{t(locale, "about.stat1")}</span>
                </div>
                <div className="rd-about-stat">
                  <strong>4</strong>
                  <span>{t(locale, "about.stat2")}</span>
                </div>
                <div className="rd-about-stat">
                  <strong>100%</strong>
                  <span>{t(locale, "about.stat3")}</span>
                </div>
              </div>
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
