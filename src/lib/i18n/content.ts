import type { Locale } from "./types";
import {
  PAGE_TRANSLATABLE_KEYS,
  SETTINGS_TRANSLATABLE_KEYS,
  applyLocalizedFields,
  pickLocalizedField,
} from "./locale-fields";
import { translateText } from "./translate";

export type SettingsLike = {
  siteName: string;
  notice?: string;
  address?: string;
  heroEyebrow?: string;
  heroTitle?: string;
  heroSubtitle?: string;
  aboutTitle?: string;
  aboutBody?: string;
  translations?: { en?: Record<string, string>; zh?: Record<string, string> };
  [key: string]: unknown;
};

/** 실시간 업무 데이터(장지 등) — 별도 캐시 번역 유지 */
export async function localizePlain(text: string | undefined | null, locale: Locale) {
  if (!text) return "";
  return translateText(text, locale);
}

export function localizeSettings<T extends SettingsLike>(settings: T, locale: Locale): T {
  return applyLocalizedFields(
    settings as Record<string, unknown>,
    SETTINGS_TRANSLATABLE_KEYS as unknown as string[],
    locale
  ) as T;
}

export function localizePageContent(
  page: {
    title?: string;
    subtitle?: string;
    body?: string;
    translations?: { en?: Record<string, string>; zh?: Record<string, string> };
  },
  locale: Locale,
  dict?: { title?: string; subtitle?: string; body?: string }
) {
  const doc = page as Record<string, unknown>;
  return {
    ...page,
    title: pickLocalizedField(doc, "title", locale, dict?.title),
    subtitle: pickLocalizedField(doc, "subtitle", locale, dict?.subtitle),
    body: pickLocalizedField(doc, "body", locale, dict?.body),
  };
}