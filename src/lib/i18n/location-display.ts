import { t } from "./dictionaries";
import { footerAddress, footerSiteName } from "./footer-display";
import type { Locale } from "./types";

export { footerAddress as publicAddress, footerSiteName as publicSiteName };

export function googleMapsUrls(locale: Locale) {
  const hl = locale === "zh" ? "zh-CN" : locale === "en" ? "en" : "ko";
  const q = encodeURIComponent(t(locale, "location.mapQuery"));
  return {
    embed: `https://www.google.com/maps?q=${q}&hl=${hl}&output=embed`,
    open: `https://www.google.com/maps/search/?api=1&query=${q}&hl=${hl}`,
  };
}