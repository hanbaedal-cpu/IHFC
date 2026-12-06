import { connectDB } from "@/lib/mongodb";
import {
  docToPlain,
  loadPageContentForLocale,
  loadSiteSettingsForLocale,
} from "@/lib/i18n/load-content";
import { Room } from "@/models/Room";
import { isFarewellPassed, publicRoomQuery } from "@/lib/rooms";
import { syncRoomsFromFunein } from "@/lib/funein-sync";
import { formatKstDate } from "@/lib/time";
import { PublicShell } from "@/components/home/PublicShell";
import { SiteFooter } from "@/components/home/SiteFooter";
import {
  StatusViewerTable,
  type StatusViewerRoom,
} from "@/components/home/StatusViewerTable";
import { getLocale } from "@/lib/i18n/locale";
import { t } from "@/lib/i18n/dictionaries";
import { localizePlain } from "@/lib/i18n/content";
import { pageSlotInlineStyle, pageTextBlockStyle } from "@/lib/page-visual";

export const dynamic = "force-dynamic";

export default async function StatusPage() {
  await connectDB();
  // 공개 뷰어 기준으로 빈소 DB를 맞춘 뒤 목록을 보여 준다.
  await syncRoomsFromFunein().catch((err) => {
    console.error("[funein-sync]", err);
  });
  const locale = await getLocale();
  const [settings, page, rooms] = await Promise.all([
    loadSiteSettingsForLocale(locale),
    loadPageContentForLocale("status", locale),
    Room.find(publicRoomQuery()).sort({ startAt: 1 }).lean(),
  ]);
  const pageRaw = docToPlain(page);
  const burialPlaces = await Promise.all(
    rooms.map((room) => localizePlain(room.burialPlace || "", locale))
  );
  const pageRecord = pageRaw as unknown as Record<string, unknown>;
  const textStyle = pageTextBlockStyle(pageRecord);
  const titleStyle = pageSlotInlineStyle(pageRecord, "title");
  const bodyStyle = pageSlotInlineStyle(pageRecord, "body");

  const viewerRooms: StatusViewerRoom[] = rooms.map((room, index) => ({
    id: String(room._id),
    roomName: room.roomName,
    deceasedName: room.deceasedName,
    hostName: room.hostName,
    burialPlace: burialPlaces[index] || "",
    deceasedPhotoUrl: room.deceasedPhotoUrl || "",
    familyText: room.familyText || "",
    startAt: room.startAt,
    encoffinAt: room.encoffinAt || room.startAt,
    farewellAt: room.farewellAt || room.endAt,
    endAt: room.endAt,
    isPast: isFarewellPassed(room.farewellAt, room.endAt),
  }));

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
