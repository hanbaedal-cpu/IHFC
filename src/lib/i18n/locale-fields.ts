import type { Locale } from "./types";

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
] as const;

export const PAGE_TRANSLATABLE_KEYS = ["title", "subtitle", "body"] as const;

export function pickLocalizedField(
  doc: Record<string, unknown>,
  field: string,
  locale: Locale
): string {
  const ko = String(doc[field] ?? "");
  if (locale === "ko") return ko;
  const translations = doc.translations as LocaleTranslations | undefined;
  const translated = translations?.[locale as TargetLocale]?.[field];
  return translated?.trim() ? translated : ko;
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