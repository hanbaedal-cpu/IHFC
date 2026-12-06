import { connectDB } from "@/lib/mongodb";
import {
  docToPlain,
  loadPageContentForLocale,
  loadSiteSettingsForLocale,
} from "@/lib/i18n/load-content";
import { formatKstDate } from "@/lib/time";
import { PublicShell } from "@/components/home/PublicShell";
import { SiteFooter } from "@/components/home/SiteFooter";
import { StatusViewerTable } from "@/components/home/StatusViewerTable";
import { getLocale } from "@/lib/i18n/locale";
import { t } from "@/lib/i18n/dictionaries";
import { pageSlotInlineStyle, pageTextBlockStyle } from "@/lib/page-visual";
import { loadPublicViewerRooms } from "@/lib/public-rooms";

export const dynamic = "force-dynamic";

export default async function StatusPage() {
  await connectDB();
  // 빈소현황은 MongoDB(+짧은 메모리 캐시)만 조회. funein→DB는 1분 스케줄러.
  const locale = await getLocale();
  const [settings, page, viewerRooms] = await Promise.all([
    loadSiteSettingsForLocale(locale),
    loadPageContentForLocale("status", locale),
    loadPublicViewerRooms(locale),
  ]);
  const pageRaw = docToPlain(page);
  const pageRecord = pageRaw as unknown as Record<string, unknown>;
  const textStyle = pageTextBlockStyle(pageRecord);
  const titleStyle = pageSlotInlineStyle(pageRecord, "title");
  const bodyStyle = pageSlotInlineStyle(pageRecord, "body");

  return (
    <main className="rd-page-fill">
      <PublicShell settings={settings} activePath="/status" locale={locale}>
        <div className="rd-page-fill-stack">
          <section className="rd-section rd-status rd-page-fill-body">
            <div className="rd-status-inner">
              <div className="rd-status-head">
                <div style={textStyle}>
                  <p className="rd-label">{t(locale, "status.label")}</p>
                  <h1 className="rd-title" style={titleStyle}>
                    {page.title || t(locale, "status.title")}
                  </h1>
                  {page.body && (
                    <p className="rd-lead" style={bodyStyle}>
                      {page.body}
                    </p>
                  )}
                </div>
                <p className="rd-status-date">
                  {formatKstDate(new Date(), locale)} {t(locale, "status.asOf")}
                </p>
              </div>
              <StatusViewerTable
                rooms={viewerRooms}
                locale={locale}
                emptyLabel={t(locale, "status.empty")}
                siteName={settings.siteName}
              />
              <p className="rd-status-note">
                ⓘ {page.body || t(locale, "status.note")}
              </p>
            </div>
          </section>
          <SiteFooter
            siteName={settings.siteName}
            address={settings.address || ""}
            phone={settings.phone || "032-500-0444"}
            locale={locale}
          />
        </div>
      </PublicShell>
    </main>
  );
}
