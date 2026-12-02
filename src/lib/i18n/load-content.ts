import { getSiteSettings } from "@/models/SiteSettings";
import { getPageContent } from "@/models/PageContent";
import type { Locale } from "./types";
import { backfillPageTranslations, backfillSettingsTranslations } from "./backfill";
import {
  type PageContentPublic,
  type SiteSettingsPublic,
  toPublicPageContent,
  toPublicSiteSettings,
} from "./public-types";
import {
  PAGE_TRANSLATABLE_KEYS,
  SETTINGS_TRANSLATABLE_KEYS,
  type LocaleTranslations,
} from "./locale-fields";

export function docToPlain<T>(doc: T): Record<string, unknown> {
  if (doc && typeof doc === "object" && "toObject" in doc) {
    return (doc as { toObject: () => Record<string, unknown> }).toObject();
  }
  return doc as Record<string, unknown>;
}

function translationsIncomplete(
  fields: Record<string, string>,
  existing?: LocaleTranslations
) {
  for (const [key, value] of Object.entries(fields)) {
    if (!value.trim()) continue;
    if (!existing?.en?.[key]?.trim() || !existing?.zh?.[key]?.trim()) return true;
  }
  return false;
}

export async function loadSiteSettingsForLocale(
  locale: Locale
): Promise<SiteSettingsPublic> {
  let raw = await getSiteSettings();
  let plain = docToPlain(raw);

  if (locale !== "ko") {
    const fields: Record<string, string> = {};
    for (const key of SETTINGS_TRANSLATABLE_KEYS) {
      fields[key] = String(plain[key] ?? "");
    }
    const existing = plain.translations as LocaleTranslations | undefined;
    if (translationsIncomplete(fields, existing)) {
      await backfillSettingsTranslations(false);
      raw = await getSiteSettings();
      plain = docToPlain(raw);
    }
  }

  return toPublicSiteSettings(plain, locale);
}

type PageKey = "about" | "facilities" | "guide" | "status" | "location";

const PAGE_DICT_KEYS: Record<
  PageKey,
  { title?: string; subtitle?: string; body?: string }
> = {
  about: {
    title: "about.link",
    body: "defaults.aboutBody",
  },
  facilities: {
    title: "facilities.title",
    body: "facilities.lead",
  },
  guide: {
    title: "guide.title",
    body: "guide.lead",
  },
  status: {
    title: "status.title",
    body: "status.note",
  },
  location: {
    title: "location.title",
    body: "location.lead",
  },
};

export async function loadPageContentForLocale(
  key: PageKey,
  locale: Locale
): Promise<PageContentPublic> {
  let raw = await getPageContent(key);
  let plain = docToPlain(raw) as {
    title?: string;
    subtitle?: string;
    body?: string;
    translations?: LocaleTranslations;
  };

  if (locale !== "ko") {
    const fields: Record<string, string> = {};
    for (const field of PAGE_TRANSLATABLE_KEYS) {
      fields[field] = String(plain[field] ?? "");
    }
    if (translationsIncomplete(fields, plain.translations)) {
      await backfillPageTranslations(false);
      raw = await getPageContent(key);
      plain = docToPlain(raw) as typeof plain;
    }
  }

  return toPublicPageContent(plain, locale, PAGE_DICT_KEYS[key]);
}