import { t } from "./dictionaries";
import type { Locale } from "./types";

/** 공개 클라이언트 컴포넌트에 넘기는 UI 라벨 */
export function publicUiLabels(locale: Locale) {
  return {
    login: t(locale, "auth.login"),
    logout: t(locale, "auth.logout"),
    menu: t(locale, "auth.menu"),
    brandHome: t(locale, "auth.brandHome"),
    mainNav: t(locale, "auth.mainNav"),
    popupDetail: t(locale, "popup.detail"),
    popupHideToday: t(locale, "popup.hideToday"),
    popupClose: t(locale, "popup.close"),
    facilityEnlargeSuffix: t(locale, "facility.enlargeSuffix"),
    facilityClose: t(locale, "facility.close"),
    consultFail: t(locale, "consult.fail"),
  };
}

export type PublicUiLabels = ReturnType<typeof publicUiLabels>;