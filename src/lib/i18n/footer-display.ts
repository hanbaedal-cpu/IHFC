import { t } from "./dictionaries";
import { containsHangul } from "./locale-fields";
import type { Locale } from "./types";

/** 푸터 주소: en/zh는 사전 주소, ko는 DB·기본 한글 */
export function footerAddress(locale: Locale, addressKo: string): string {
  if (locale === "ko") {
    return (
      addressKo ||
      "인천광역시 부평구 무네미로 446 근로복지공단 인천병원 (구산동 47-3)"
    );
  }
  return `${t(locale, "location.addressLine1")} ${t(locale, "location.addressLine2")}`;
}

/** 푸터 기관명: 번역본이 없고 한글 기본값이면 locale 사전 사용 */
export function footerSiteName(locale: Locale, siteName: string): string {
  const trimmed = siteName.trim();
  const defaultKo = t("ko", "defaults.siteName");
  if (locale === "ko") return trimmed || defaultKo;
  const localizedDefault = t(locale, "defaults.siteName");
  if (!trimmed || trimmed === defaultKo || containsHangul(trimmed)) {
    return localizedDefault;
  }
  return trimmed;
}