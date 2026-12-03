"use client";

import { t } from "@/lib/i18n/dictionaries";
import { footerAddress, footerSiteName } from "@/lib/i18n/footer-display";
import type { Locale } from "@/lib/i18n/types";

export function SiteFooter({
  siteName,
  address,
  phone,
  locale = "ko",
}: {
  siteName: string;
  address: string;
  phone: string;
  locale?: Locale;
}) {
  const displayName = footerSiteName(locale, siteName);
  const displayAddress = footerAddress(locale, address);

  return (
    <footer className="rd-footer">
      <div className="site-container rd-footer-inner">
        <div>
          <strong>{displayName}</strong>
          <p>
            {displayAddress} · {t(locale, "footer.mainPhone")} {phone}
          </p>
        </div>
        <p className="rd-footer-copy">
          © {new Date().getFullYear()} {t(locale, "footer.copyrightOrg")}
        </p>
      </div>
    </footer>
  );
}