import Link from "next/link";
import { connectDB } from "@/lib/mongodb";
import { getSiteSettings } from "@/models/SiteSettings";
import { docToPlain, loadSiteSettingsForLocale } from "@/lib/i18n/load-content";
import { Room } from "@/models/Room";
import { isFarewellPassed, publicRoomQuery } from "@/lib/rooms";
import { maskName } from "@/lib/utils";
import { formatKstDate, formatKstMonthDayTime } from "@/lib/time";
import { ABOUT_IMAGE, HERO_IMAGE } from "@/lib/site-content";
import {
  getFacilitiesForLocale,
  getGuideStepsForLocale,
} from "@/models/StaticBundle";
import { PublicShell } from "@/components/home/PublicShell";
import { ConsultationForm } from "@/components/home/ConsultationForm";
import { FacilityGallery } from "@/components/home/FacilityGallery";
import { SiteFooter } from "@/components/home/SiteFooter";
import { CopyAddressButton } from "@/components/home/CopyAddressButton";
import { getLocale } from "@/lib/i18n/locale";
import { t } from "@/lib/i18n/dictionaries";
import {
  googleMapsUrls,
  publicAddress,
  publicSiteName,
} from "@/lib/i18n/location-display";
import { localizePlain } from "@/lib/i18n/content";
import { pickLocalizedField } from "@/lib/i18n/locale-fields";
import { publicUiLabels } from "@/lib/i18n/public-labels";
import {
  settingsHeroCopyStyle,
  settingsSlotInlineStyle,
} from "@/lib/page-visual";
import { buildHeroMaskStyle } from "@/lib/visual-style";
export const dynamic = "force-dynamic";

const GUIDE_ICONS = ["☎", "🏥", "♥", "🚗", "⚱"];

/** Readdy 미리보기와 동일한 히어로 제목 강조(국문 기본 문구) */
function renderHeroTitle(title: string) {
  const normalized = title.replace(/\s+/g, " ").trim();
  if (
    normalized === "깊은 슬픔 곁에 따뜻한 위로가 되겠습니다" ||
    title.replace(/\r/g, "") === "깊은 슬픔 곁에\n따뜻한 위로가 되겠습니다"
  ) {
    return (
      <>
        <strong className="rd-hero-title-strong">깊은 슬픔 곁에</strong>
        <br />
        <span className="rd-hero-title-light">따뜻한 위로가 </span>
        <strong className="rd-hero-title-strong">되겠습니다</strong>
      </>
    );
  }
  return title;
}

/** Readdy 미리보기와 동일한 본문 줄바꿈(국문 기본 문구) */
function renderHeroSubtitle(text: string) {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (
    normalized ===
    "유가족의 마음을 먼저 헤아리며, 장례의 모든 절차를 품격 있고 정성스럽게 함께하겠습니다."
  ) {
    return (
      <>
        유가족의 마음을 먼저 헤아리며, 장례의 모든 절차를 품격 있고
        <br className="rd-hero-text-break" />
        정성스럽게 함께하겠습니다.
      </>
    );
  }
  return text;
}

export default async function HomePage() {
  await connectDB();
  const locale = await getLocale();
  const settingsRaw = await getSiteSettings();
  const settings = await loadSiteSettingsForLocale(locale);
  const settingsPlain = docToPlain(settingsRaw);
  const rooms = await Room.find(publicRoomQuery())
    .sort({ startAt: 1 })
    .lean();

  const [facilities, guideSteps] = await Promise.all([
    getFacilitiesForLocale(locale),
    getGuideStepsForLocale(locale),
  ]);

  const burialPlaces = await Promise.all(
    rooms.map((room) => localizePlain(room.burialPlace || "", locale))
  );

  const phone = settings.phone || "032-500-0444";
  const hospitalPhone = settings.hospitalPhone || "032-500-0114";
  const tel = phone.replace(/\D/g, "");
  const displaySiteName = publicSiteName(locale, settings.siteName);
  const address = publicAddress(locale, settings.address);
  const { open: googleMap } = googleMapsUrls(locale);
  const heroImg =
    (typeof settingsRaw.heroImageUrl === "string" && settingsRaw.heroImageUrl) ||
    HERO_IMAGE;
  const aboutImg =
    (typeof settingsRaw.aboutImageUrl === "string" && settingsRaw.aboutImageUrl) ||
    ABOUT_IMAGE;
  const mapImg =
    (typeof settingsRaw.locationMapUrl === "string" && settingsRaw.locationMapUrl) ||
    "/images/location-guide-map.png";
  const loc = (field: string) => pickLocalizedField(settingsRecord, field, locale);
  const settingsRecord = settingsPlain;
  const heroCopyStyle = settingsHeroCopyStyle(settingsRecord);
  const heroEyebrowStyle = settingsSlotInlineStyle(settingsRecord, "heroEyebrow");
  const heroTitleStyle = settingsSlotInlineStyle(settingsRecord, "heroTitle");
  const heroSubtitleStyle = settingsSlotInlineStyle(
    settingsRecord,
    "heroSubtitle"
  );
  const heroTitle = pickLocalizedField(settingsPlain, "heroTitle", locale);
  const ui = publicUiLabels(locale);

  const transport = [
    {
      key: "subway",
      title: loc("locSubwayTitle"),
      lines: [loc("locSubwayL1"), loc("locSubwayL2")],
      icon: t(locale, "transport.icon.subway"),
    },
    {
      key: "bus",
      title: loc("locBusTitle"),
      lines: [loc("locBusL1"), loc("locBusL2"), loc("locBusL3")],
      icon: t(locale, "transport.icon.bus"),
    },
    {
      key: "car",
      title: loc("locCarTitle"),
      lines: [loc("locCarL1"), loc("locCarL2")],
      icon: t(locale, "transport.icon.car"),
    },
    {
      key: "parking",
      title: loc("locParkingTitle"),
      lines: [loc("locParkingL1"), loc("locParkingL2")],
      icon: "P",
    },
  ];

  return (
    <main id="top">
      <PublicShell settings={settings} locale={locale}>
        <section className="rd-hero">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="rd-hero-img"
            src={heroImg}
            alt={`${t(locale, "defaults.siteName")}`}
          />
          <div
            className="rd-hero-mask"
            style={buildHeroMaskStyle(settingsRecord)}
          />
          <div className="site-container rd-hero-inner">
            <div className="rd-hero-copy" style={heroCopyStyle}>
              <p className="rd-eyebrow" style={heroEyebrowStyle}>
                {pickLocalizedField(settingsPlain, "heroEyebrow", locale)}
              </p>
              <h1
                className="rd-hero-title"
                style={{ whiteSpace: "pre-line", ...heroTitleStyle }}
              >
                {renderHeroTitle(heroTitle)}
              </h1>
              <p className="rd-hero-text" style={heroSubtitleStyle}>
                {renderHeroSubtitle(
                  pickLocalizedField(settingsPlain, "heroSubtitle", locale)
                )}
              </p>
              <div className="rd-hero-cta">
                <Link className="rd-btn-primary" href="/status">
                  {t(locale, "hero.statusCta")}
                </Link>
                <a className="rd-btn-ghost" href={`tel:${tel}`}>
                  <span className="rd-btn-icon" aria-hidden>
                    <svg viewBox="0 0 24 24" width="16" height="16">
                      <path
                        fill="currentColor"
                        d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1.1-.2 1.2.4 2.5.6 3.8.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.6 21 3 13.4 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.6.6 3.8.1.4 0 .8-.3 1.1l-2.2 2.9z"
                      />
                    </svg>
                  </span>
                  {phone}
                </a>
              </div>
              <div className="rd-hero-points">
                <span className="rd-hero-point">
                  <span className="rd-hero-point-icon" aria-hidden>
                    <svg viewBox="0 0 24 24" width="18" height="18">
                      <circle
                        cx="12"
                        cy="12"
                        r="8.25"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                      />
                      <path
                        d="M12 7.5v5l3.2 1.9"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                  {t(locale, "hero.point1").replace(/^⏱\s*/, "")}
                </span>
                <span className="rd-hero-point">
                  <span className="rd-hero-point-icon" aria-hidden>
                    <svg viewBox="0 0 24 24" width="18" height="18">
                      <path
                        d="M3.5 15.5h11.5V9.2H8.1L6.2 7H3.5v8.5z"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M15 15.5h3.2l2.3-3.2V9.2H15v6.3z"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinejoin="round"
                      />
                      <circle
                        cx="7.2"
                        cy="15.8"
                        r="1.55"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                      />
                      <circle
                        cx="17.2"
                        cy="15.8"
                        r="1.55"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                      />
                    </svg>
                  </span>
                  {t(locale, "hero.point2").replace(/^🚗\s*/, "")}
                </span>
                <span className="rd-hero-point">
                  <span className="rd-hero-point-icon" aria-hidden>
                    <svg viewBox="0 0 24 24" width="18" height="18">
                      <path
                        d="M12 19.2s-6.4-3.9-6.4-8.1A3.5 3.5 0 0 1 12 8.2a3.5 3.5 0 0 1 6.4 2.9c0 4.2-6.4 8.1-6.4 8.1z"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                  {t(locale, "hero.point3").replace(/^♥\s*/, "")}
                </span>
              </div>
            </div>
            <ConsultationForm
              phone={phone}
              locale={locale}
              style={(() => {
                // 카드는 CSS 여백(.rd-consult padding)을 쓰므로 인라인 padding/borderRadius는 제외
                const { padding, borderRadius, ...cardStyle } =
                  settingsSlotInlineStyle(settingsRecord, "consultCard");
                void padding;
                void borderRadius;
                return cardStyle;
              })()}
              styles={{
                label: settingsSlotInlineStyle(settingsRecord, "consultLabel"),
                title: settingsSlotInlineStyle(settingsRecord, "consultTitle"),
                lead: settingsSlotInlineStyle(settingsRecord, "consultLead"),
                name: settingsSlotInlineStyle(settingsRecord, "consultName"),
                phone: settingsSlotInlineStyle(settingsRecord, "consultPhone"),
                submit: settingsSlotInlineStyle(settingsRecord, "consultSubmit"),
              }}
              labels={{
                label: pickLocalizedField(
                  settingsPlain,
                  "consultLabel",
                  locale
                ),
                title: pickLocalizedField(
                  settingsPlain,
                  "consultTitle",
                  locale,
                  "consult.title"
                ),
                lead: pickLocalizedField(
                  settingsPlain,
                  "consultLead",
                  locale,
                  "consult.lead"
                ),
                name: pickLocalizedField(
                  settingsPlain,
                  "consultName",
                  locale,
                  "consult.name"
                ),
                phone: pickLocalizedField(
                  settingsPlain,
                  "consultPhone",
                  locale,
                  "consult.phone"
                ),
                nameLabel: t(locale, "consult.nameLabel"),
                phoneLabel: t(locale, "consult.phoneLabel"),
                agree: t(locale, "consult.agree"),
                submit: pickLocalizedField(
                  settingsPlain,
                  "consultSubmit",
                  locale,
                  "consult.submit"
                ),
                submitting: t(locale, "consult.submitting"),
                success: t(locale, "consult.success"),
                fail: ui.consultFail,
                emergency: t(locale, "consult.emergency"),
                callPlease: t(locale, "consult.callPlease"),
              }}
            />
          </div>
        </section>

        <section id="about" className="rd-section rd-about">
          <div className="rd-wrap rd-about-grid">
            <div className="rd-about-photo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={aboutImg} alt={`${t(locale, "defaults.siteName")}`} />
            </div>
            <div>
              <p className="rd-label">{t(locale, "about.label")}</p>
              <h2
                className="rd-title"
                style={settingsSlotInlineStyle(settingsRecord, "aboutTitle")}
              >
                {pickLocalizedField(settingsPlain, "aboutTitle", locale)}
              </h2>
              <p
                className="rd-lead"
                style={settingsSlotInlineStyle(settingsRecord, "aboutBody")}
              >
                {pickLocalizedField(settingsPlain, "aboutBody", locale)}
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

        <section id="facilities" className="rd-section rd-facilities">
          <div className="rd-wrap">
            <p className="rd-label">{t(locale, "facilities.label")}</p>
            <h2 className="rd-title">{t(locale, "facilities.title")}</h2>
            <p className="rd-lead" style={{ marginInline: "auto", maxWidth: "40rem" }}>
              {t(locale, "facilities.lead")}
            </p>
            <p style={{ marginTop: "0.5rem", color: "var(--rd-text-muted)", fontSize: "0.86rem" }}>
              {t(locale, "facilities.click")}
            </p>
            <FacilityGallery
              facilities={facilities}
              labels={{
                enlargeSuffix: ui.facilityEnlargeSuffix,
                close: ui.facilityClose,
              }}
            />
          </div>
        </section>

        <section id="guide" className="rd-section rd-guide">
          <div className="rd-guide-inner">
            <p className="rd-label">{t(locale, "guide.label")}</p>
            <h2 className="rd-title">{t(locale, "guide.title")}</h2>
            <p className="rd-lead">{t(locale, "guide.lead")}</p>
            <div className="rd-guide-steps">
              {guideSteps.map((step, index) => (
                <article key={step.title} className="rd-guide-step">
                  <div className="rd-guide-head">
                    <div className="rd-guide-icon" aria-hidden>
                      {GUIDE_ICONS[index] || "·"}
                    </div>
                    <div>
                      <p className="rd-guide-meta">{step.meta}</p>
                      <h3>{step.title}</h3>
                    </div>
                  </div>
                  <ul>
                    {step.items.map((item) => (
                      <li key={item}>
                        <span className="dot" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
            <div className="rd-guide-cta">
              <div>
                <p>{t(locale, "guide.help")}</p>
                <strong>{t(locale, "guide.help2")}</strong>
              </div>
              <a href={`tel:${tel}`}>☎ {phone}</a>
            </div>
          </div>
        </section>

        <section id="status" className="rd-section rd-status">
          <div className="rd-status-inner">
            <div className="rd-status-head">
              <div>
                <p className="rd-label">{t(locale, "status.label")}</p>
                <h2 className="rd-title">{t(locale, "status.title")}</h2>
              </div>
              <p className="rd-status-date">
                {formatKstDate(new Date(), locale)} {t(locale, "status.asOf")}
              </p>
            </div>
            <div className="rd-table-wrap">
              <table className="rd-table">
                <thead>
                  <tr>
                    <th>{t(locale, "status.col.room")}</th>
                    <th>{t(locale, "status.col.deceased")}</th>
                    <th>{t(locale, "status.col.host")}</th>
                    <th>{t(locale, "status.col.farewell")}</th>
                    <th>{t(locale, "status.col.place")}</th>
                  </tr>
                </thead>
                <tbody>
                  {rooms.length === 0 && (
                    <tr>
                      <td colSpan={5}>{t(locale, "status.empty")}</td>
                    </tr>
                  )}
                  {rooms.map((room, index) => (
                    <tr
                      key={String(room._id)}
                      className={
                        isFarewellPassed(room.farewellAt, room.endAt) ? "is-past" : undefined
                      }
                    >
                      <td className="room">{room.roomName}</td>
                      <td>
                        {t(locale, "deceased.prefix")} {maskName(room.deceasedName)}
                      </td>
                      <td>
                        {t(locale, "host.prefix")} {maskName(room.hostName)}
                      </td>
                      <td>
                        {room.farewellAt
                          ? formatKstMonthDayTime(room.farewellAt, locale)
                          : "-"}
                      </td>
                      <td>{burialPlaces[index] || "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="rd-status-note">ⓘ {t(locale, "status.note")}</p>
          </div>
        </section>

        <section id="location" className="loc-page">
          <div className="loc-wrap">
            <div className="loc-head">
              <div>
                <p className="loc-label">{loc("locLabel")}</p>
                <h2 className="loc-title">{loc("locTitle")}</h2>
                <p className="loc-lead">{loc("locLead")}</p>
              </div>
              <a className="loc-consult" href={`tel:${tel}`}>
                ☎ {loc("locConsultLabel")} {phone}
              </a>
            </div>

            <div className="loc-main">
              <div className="loc-address">
                <div>
                  <p className="loc-address-label">{loc("locAddressLabel")}</p>
                  <h3 className="loc-address-title">{displaySiteName}</h3>
                  <div className="loc-rows">
                    <div className="loc-row">
                      <span className="loc-row-icon">📍</span>
                      <p className="loc-row-text">
                        {loc("locAddressLine1")}
                        <br />
                        {loc("locAddressLine2")}
                        <span className="loc-row-muted">
                          {loc("locZip")} 21417
                        </span>
                      </p>
                    </div>
                    <div className="loc-row">
                      <span className="loc-row-icon">☎</span>
                      <p className="loc-row-text">
                        {loc("locHallPhone")} {phone}
                        <span className="loc-row-muted">
                          {loc("locHospitalPhone")} {hospitalPhone}
                        </span>
                      </p>
                    </div>
                  </div>
                </div>
                <div className="loc-actions">
                  <CopyAddressButton
                    address={address}
                    label={loc("locCopyLabel")}
                    doneLabel={t(locale, "location.copied")}
                    className="loc-copy-btn"
                  />
                  <a className="loc-call-btn" href={`tel:${tel}`}>
                    ☎ {loc("locCallLabel")}
                  </a>
                </div>
              </div>
              <div className="loc-map">
                <a
                  className="loc-map-open"
                  href={googleMap}
                  target="_blank"
                  rel="noreferrer"
                >
                  {loc("locOpenMapLabel")}
                </a>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  className="loc-map-img"
                  src={mapImg}
                  alt={loc("locTitle")}
                  loading="lazy"
                />
              </div>
            </div>

            <div className="loc-transport">
              {transport.map((item) => (
                <article key={item.key} className="loc-card">
                  <div className="loc-card-icon">{item.icon}</div>
                  <h3 className="loc-card-title">{item.title}</h3>
                  <ul className="loc-card-list">
                    {item.lines.map((line) => (
                      <li key={line}>
                        <span className="loc-dot" />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>

            <div className="loc-foot">
              <p className="loc-note">
                <span aria-hidden>ⓘ</span>
                {loc("locNote")}
              </p>
              <a href={`tel:${tel}`} className="loc-inquiry">
                → {loc("locInquiry")}
              </a>
            </div>
          </div>
        </section>

        <SiteFooter
          siteName={settings.siteName}
          address={address}
          phone={settings.phone || phone}
          locale={locale}
        />
      </PublicShell>
    </main>
  );
}
