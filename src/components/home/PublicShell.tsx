import { SiteHeader } from "@/components/home/SiteHeader";
import { SnsBar } from "@/components/home/SnsBar";
import { SitePopup } from "@/components/home/SitePopup";
import { NAV_ITEMS } from "@/lib/site-content";
import { t } from "@/lib/i18n/dictionaries";
import { publicUiLabels } from "@/lib/i18n/public-labels";
import type { Locale } from "@/lib/i18n/types";

type SettingsLike = {
  siteName: string;
  phone?: string;
  notice?: string;
  facebookUrl?: string;
  instagramUrl?: string;
  youtubeUrl?: string;
  naverBlogUrl?: string;
};

export function PublicShell({
  settings,
  activePath = "",
  children,
  locale = "ko",
}: {
  settings: SettingsLike;
  activePath?: string;
  children: React.ReactNode;
  locale?: Locale;
}) {
  const navItems = NAV_ITEMS.map((item) => ({
    href: item.href,
    label: t(locale, `nav.${item.key}`),
  }));
  const ui = publicUiLabels(locale);
  const phone = settings.phone || "032-500-0444";
  const notice =
    settings.notice ||
    "근로복지공단 인천병원 장례식장은 24시간 상담 및 고인 이송을 지원합니다.";

  return (
    <>
      <SiteHeader
        siteName={settings.siteName}
        activePath={activePath}
        locale={locale}
        phone={phone}
        notice={notice}
        navItems={navItems}
        labels={{
          sitemap: t(locale, "nav.sitemap"),
          siteManage: t(locale, "nav.siteManage"),
          workManage: t(locale, "nav.workManage"),
          mgmtManage: t(locale, "nav.mgmtManage"),
          systemManage: t(locale, "nav.systemManage"),
          login: ui.login,
          logout: ui.logout,
          menu: ui.menu,
          brandHome: ui.brandHome,
          mainNav: ui.mainNav,
          consult24: t(locale, "nav.consult24"),
        }}
      />
      {children}
      <SnsBar
        facebookUrl={settings.facebookUrl}
        instagramUrl={settings.instagramUrl}
        youtubeUrl={settings.youtubeUrl}
        naverBlogUrl={settings.naverBlogUrl}
        unregisteredLabel={t(locale, "sns.unregistered")}
      />
      <SitePopup
        labels={{
          detail: ui.popupDetail,
          hideToday: ui.popupHideToday,
          close: ui.popupClose,
        }}
      />
    </>
  );
}
