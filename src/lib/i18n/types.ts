export type Locale = "ko" | "en" | "zh";

export const LOCALES: Locale[] = ["ko", "en", "zh"];

export const LOCALE_META: Record<
  Locale,
  { label: string; button: string; flag: string }
> = {
  ko: { label: "한국어", button: "한국", flag: "KR" },
  en: { label: "English", button: "미국", flag: "US" },
  zh: { label: "中文", button: "중국", flag: "CN" },
};

export const LOCALE_COOKIE = "ihfc_locale";
