import { SiteHeader } from "@/components/home/SiteHeader";
import { SnsBar } from "@/components/home/SnsBar";
import { SitePopup } from "@/components/home/SitePopup";
import { NAV_ITEMS } from "@/lib/site-content";
import { t } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/types";

type SettingsLike = {
  siteName: string;
  phone?: string;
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

  return (
    <>
      <SiteHeader
        siteName={settings.siteName}
        activePath={activePath}
        locale={locale}
        navItems={navItems}
        labels={{
          sitemap: t(locale, "nav.sitemap"),
          siteManage: t(locale, "nav.siteManage"),
          workManage: t(locale, "nav.workManage"),
        }}
      />
      {children}
      <SnsBar
        facebookUrl={settings.facebookUrl}
        instagramUrl={settings.instagramUrl}
        youtubeUrl={settings.youtubeUrl}
        naverBlogUrl={settings.naverBlogUrl}
      />
      <SitePopup />
    </>
  );
}
