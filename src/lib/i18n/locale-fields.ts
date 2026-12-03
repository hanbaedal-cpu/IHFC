import type { Locale } from "./types";
import { t } from "./dictionaries";

export type TargetLocale = "en" | "zh";

export type LocaleTranslations = {
  en?: Record<string, string>;
  zh?: Record<string, string>;
};

/** CMS·설정 한글 필드 → en/zh 번역 저장 대상 */
export const SETTINGS_TRANSLATABLE_KEYS = [
  "siteName",
  "notice",
  "heroEyebrow",
  "heroTitle",
  "heroSubtitle",
  "aboutTitle",
  "aboutBody",
  "consultLabel",
  "consultTitle",
  "consultLead",
  "consultName",
  "consultPhone",
  "consultSubmit",
  "locLabel",
  "locTitle",
  "locLead",
  "locAddressLabel",
  "locAddressLine1",
  "locAddressLine2",
  "locZip",
  "locHallPhone",
  "locHospitalPhone",
  "locCallLabel",
  "locCopyLabel",
  "locOpenMapLabel",
  "locNote",
  "locInquiry",
  "locConsultLabel",
  "locSubwayTitle",
  "locSubwayL1",
  "locSubwayL2",
  "locBusTitle",
  "locBusL1",
  "locBusL2",
  "locBusL3",
  "locCarTitle",
  "locCarL1",
  "locCarL2",
  "locParkingTitle",
  "locParkingL1",
  "locParkingL2",
] as const;

export const PAGE_TRANSLATABLE_KEYS = ["title", "subtitle", "body"] as const;

/** DB 번역 없을 때 사전 폴백 (기본 홈·소개 문구) */
export function containsHangul(text: string): boolean {
  return /[\u3131-\uD79D]/.test(text);
}

export const SETTINGS_DICTIONARY_FALLBACK: Partial<
  Record<(typeof SETTINGS_TRANSLATABLE_KEYS)[number], string>
> = {
  siteName: "defaults.siteName",
  heroEyebrow: "defaults.heroEyebrow",
  heroTitle: "defaults.heroTitle",
  heroSubtitle: "defaults.heroSubtitle",
  aboutTitle: "defaults.aboutTitle",
  aboutBody: "defaults.aboutBody",
  locLabel: "location.label",
  locTitle: "location.title",
  locLead: "location.lead",
  locAddressLabel: "location.addressLabel",
  locAddressLine1: "location.addressLine1",
  locAddressLine2: "location.addressLine2",
  locZip: "location.zip",
  locHallPhone: "location.hallPhone",
  locHospitalPhone: "location.hospitalPhone",
  locCallLabel: "location.call",
  locCopyLabel: "location.copy",
  locOpenMapLabel: "location.openMap",
  locNote: "location.note",
  locInquiry: "location.inquiry",
  locConsultLabel: "nav.consult24",
  locSubwayTitle: "location.subway.use",
  locSubwayL1: "location.subway.l1",
  locSubwayL2: "location.subway.l2",
  locBusTitle: "location.bus.use",
  locBusL1: "location.bus.l1",
  locBusL2: "location.bus.l2",
  locBusL3: "location.bus.l3",
  locCarTitle: "location.car.use",
  locCarL1: "location.car.l1",
  locCarL2: "location.car.l2",
  locParkingTitle: "location.parking.use",
  locParkingL1: "location.parking.l1",
  locParkingL2: "location.parking.l2",
};

export function pickLocalizedField(
  doc: Record<string, unknown>,
  field: string,
  locale: Locale,
  fallbackDictKey?: string
): string {
  const ko = String(doc[field] ?? "").trim();
  const dictKey =
    fallbackDictKey ||
    SETTINGS_DICTIONARY_FALLBACK[field as keyof typeof SETTINGS_DICTIONARY_FALLBACK];

  if (locale === "ko") {
    return ko || (dictKey ? t("ko", dictKey) : "");
  }

  const dictValue = dictKey ? t(locale, dictKey) : "";
  const translations = doc.translations as LocaleTranslations | undefined;
  const translated = translations?.[locale as TargetLocale]?.[field]?.trim();
  if (translated && translated !== ko) {
    if (containsHangul(translated)) return dictValue || translated;
    return translated;
  }

  if (dictKey) return dictValue;
  return ko;
}

export function applyLocalizedFields<T extends Record<string, unknown>>(
  doc: T,
  fields: readonly string[],
  locale: Locale
): T {
  if (locale === "ko") return doc;
  const next = { ...doc };
  for (const field of fields) {
    (next as Record<string, unknown>)[field] = pickLocalizedField(
      doc as Record<string, unknown>,
      field,
      locale
    );
  }
  return next;
}