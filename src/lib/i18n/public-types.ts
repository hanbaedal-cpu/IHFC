import type { LocaleTranslations } from "./locale-fields";
import { pickLocalizedField } from "./locale-fields";
import { localizePageContent, localizeSettings, type SettingsLike } from "./content";
import type { Locale } from "./types";

export type SiteSettingsPublic = {
  siteName: string;
  phone: string;
  hospitalPhone: string;
  address: string;
  notice: string;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  aboutTitle: string;
  aboutBody: string;
  facebookUrl: string;
  instagramUrl: string;
  youtubeUrl: string;
  naverBlogUrl: string;
  heroImageUrl: string;
  translations?: LocaleTranslations;
};

export type PageContentPublic = {
  title: string;
  subtitle: string;
  body: string;
  translations?: LocaleTranslations;
  fontSizePercent?: number;
  slotStyles?: Record<string, unknown>;
  imageUrl?: string;
  fontFamily?: string;
  fontSize?: string;
  textColor?: string;
  backgroundColor?: string;
};

export function toPublicSiteSettings(
  plain: Record<string, unknown>,
  locale: Locale
): SiteSettingsPublic {
  const localized = localizeSettings(
    { ...plain, siteName: String(plain.siteName ?? "") } as SettingsLike,
    locale
  );
  return {
    siteName: pickLocalizedField(plain, "siteName", locale),
    phone: String(plain.phone ?? "032-500-0444"),
    hospitalPhone: String(plain.hospitalPhone ?? "032-500-0114"),
    address: String(plain.address ?? ""),
    notice: String(localized.notice ?? ""),
    heroEyebrow: String(localized.heroEyebrow ?? ""),
    heroTitle: String(localized.heroTitle ?? ""),
    heroSubtitle: String(localized.heroSubtitle ?? ""),
    aboutTitle: String(localized.aboutTitle ?? ""),
    aboutBody: String(localized.aboutBody ?? ""),
    facebookUrl: String(plain.facebookUrl ?? ""),
    instagramUrl: String(plain.instagramUrl ?? ""),
    youtubeUrl: String(plain.youtubeUrl ?? ""),
    naverBlogUrl: String(plain.naverBlogUrl ?? ""),
    heroImageUrl: String(plain.heroImageUrl ?? ""),
    translations: plain.translations as LocaleTranslations | undefined,
  };
}

export function toPublicPageContent(
  plain: Record<string, unknown>,
  locale: Locale,
  dict?: { title?: string; subtitle?: string; body?: string }
): PageContentPublic {
  const page = localizePageContent(
    {
      title: String(plain.title ?? ""),
      subtitle: String(plain.subtitle ?? ""),
      body: String(plain.body ?? ""),
      translations: plain.translations as LocaleTranslations | undefined,
    },
    locale,
    dict
  );
  return {
    title: String(page.title ?? ""),
    subtitle: String(page.subtitle ?? ""),
    body: String(page.body ?? ""),
    translations: plain.translations as LocaleTranslations | undefined,
    fontSizePercent:
      typeof plain.fontSizePercent === "number" ? plain.fontSizePercent : undefined,
    slotStyles: plain.slotStyles as Record<string, unknown> | undefined,
    imageUrl: typeof plain.imageUrl === "string" ? plain.imageUrl : undefined,
    fontFamily: typeof plain.fontFamily === "string" ? plain.fontFamily : undefined,
    fontSize: typeof plain.fontSize === "string" ? plain.fontSize : undefined,
    textColor: typeof plain.textColor === "string" ? plain.textColor : undefined,
    backgroundColor:
      typeof plain.backgroundColor === "string" ? plain.backgroundColor : undefined,
  };
}