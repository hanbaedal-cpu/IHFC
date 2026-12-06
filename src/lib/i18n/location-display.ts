import { t } from "./dictionaries";
import { footerAddress, footerSiteName } from "./footer-display";
import type { Locale } from "./types";

export { footerAddress as publicAddress, footerSiteName as publicSiteName };

/** 근로복지공단 인천병원 — Readdy #location과 동일한 Google Maps embed */
export function googleMapsUrls(locale: Locale) {
  const hl = locale === "zh" ? "zh-CN" : locale === "en" ? "en" : "ko";
  const label = encodeURIComponent(t(locale, "location.mapQuery"));
  return {
    // Readdy: https://www.google.com/maps?q=근로복지공단 인천병원&output=embed
    embed: `https://www.google.com/maps?q=${label}&hl=${hl}&z=16&output=embed`,
    open: `https://www.google.com/maps/search/?api=1&query=${label}&hl=${hl}`,
  };
}