import { t } from "@/lib/i18n/dictionaries";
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
  return (
    <footer className="rd-footer">
      <div className="site-container rd-footer-inner">
        <div>
          <strong>{siteName}</strong>
          <p>
            {address} · {t(locale, "footer.mainPhone")} {phone}
          </p>
        </div>
        <p className="rd-footer-copy">
          © {new Date().getFullYear()} KCOMWEL Incheon Hospital Funeral Center.
        </p>
      </div>
    </footer>
  );
}
