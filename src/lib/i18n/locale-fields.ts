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