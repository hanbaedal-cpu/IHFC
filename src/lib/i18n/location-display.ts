import { t } from "./dictionaries";
import { footerAddress, footerSiteName } from "./footer-display";
import type { Locale } from "./types";

export { footerAddress as publicAddress, footerSiteName as publicSiteName };

/** 근로복지공단 인천병원 — 공통 좌표 (지도 UI·검색 안정) */
const MAP_LATLNG = "37.508872,126.721389";

export function googleMapsUrls(locale: Locale) {
  const hl = locale === "zh" ? "zh-CN" : locale === "en" ? "en" : "ko";
  const label = encodeURIComponent(t(locale, "location.mapQuery"));
  const ll = encodeURIComponent(MAP_LATLNG);
  return {
    embed: `https://maps.google.com/maps?hl=${hl}&ll=${ll}&q=${label}&z=16&output=embed`,
    open: `https://www.google.com/maps/search/?api=1&query=${label}&hl=${hl}`,
  };
}