"use client";

import { usePathname, useRouter } from "next/navigation";
import { useId, useTransition } from "react";
import { LOCALE_META, LOCALES, type Locale } from "@/lib/i18n/types";

function FlagKo() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="lang-flag-svg">
      <rect width="24" height="24" rx="12" fill="#fff" />
      <circle cx="12" cy="12" r="4.1" fill="#CD2E3A" />
      <path d="M12 7.9a4.1 4.1 0 0 1 0 8.2 4.1 4.1 0 0 0 0-8.2z" fill="#0047A0" />
      <g stroke="#111" strokeWidth="1.05" strokeLinecap="round">
        <path d="M5.2 6.4l2.1-2.1M4.4 7.6l2.9-2.9M6.4 5.6l.8-.8" />
        <path d="M18.8 17.6l-2.1 2.1M19.6 16.4l-2.9 2.9M17.6 18.4l-.8.8" />
        <path d="M18.8 6.4l-2.1-2.1M19.6 7.6l-2.9-2.9M17.6 5.6l-.8-.8" />
        <path d="M5.2 17.6l2.1 2.1M4.4 16.4l2.9 2.9M6.4 18.4l.8.8" />
      </g>
    </svg>
  );
}

function FlagUs({ clipId }: { clipId: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="lang-flag-svg">
      <defs>
        <clipPath id={clipId}>
          <rect width="24" height="24" rx="12" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect width="24" height="24" fill="#B22234" />
        <path
          fill="#fff"
          d="M0 2.8h24v2.15H0zm0 4.3h24v2.15H0zm0 4.3h24v2.15H0zm0 4.3h24v2.15H0z"
        />
        <rect width="11.2" height="11.2" fill="#3C3B6E" />
        <g fill="#fff">
          <circle cx="2.2" cy="2.2" r="0.55" />
          <circle cx="4.6" cy="2.2" r="0.55" />
          <circle cx="7" cy="2.2" r="0.55" />
          <circle cx="9.4" cy="2.2" r="0.55" />
          <circle cx="3.4" cy="4" r="0.55" />
          <circle cx="5.8" cy="4" r="0.55" />
          <circle cx="8.2" cy="4" r="0.55" />
          <circle cx="2.2" cy="5.8" r="0.55" />
          <circle cx="4.6" cy="5.8" r="0.55" />
          <circle cx="7" cy="5.8" r="0.55" />
          <circle cx="9.4" cy="5.8" r="0.55" />
          <circle cx="3.4" cy="7.6" r="0.55" />
          <circle cx="5.8" cy="7.6" r="0.55" />
          <circle cx="8.2" cy="7.6" r="0.55" />
          <circle cx="2.2" cy="9.4" r="0.55" />
          <circle cx="4.6" cy="9.4" r="0.55" />
          <circle cx="7" cy="9.4" r="0.55" />
          <circle cx="9.4" cy="9.4" r="0.55" />
        </g>
      </g>
    </svg>
  );
}

function FlagCn({ clipId }: { clipId: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="lang-flag-svg">
      <defs>
        <clipPath id={clipId}>
          <rect width="24" height="24" rx="12" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect width="24" height="24" fill="#DE2910" />
        <polygon
          fill="#FFDE00"
          points="5.4,3.2 6.2,5.6 8.8,5.6 6.7,7.1 7.5,9.5 5.4,8 3.3,9.5 4.1,7.1 2,5.6 4.6,5.6"
        />
        <g fill="#FFDE00">
          <circle cx="11.2" cy="3.6" r="0.7" />
          <circle cx="13.1" cy="5.3" r="0.7" />
          <circle cx="13.1" cy="7.7" r="0.7" />
          <circle cx="11.2" cy="9.4" r="0.7" />
        </g>
      </g>
    </svg>
  );
}

export function LanguageSwitcher({ locale }: { locale: Locale }) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const uid = useId().replace(/:/g, "");

  async function setLocale(next: Locale) {
    if (next === locale || pending) return;
    await fetch("/api/locale", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ locale: next }),
    });
    startTransition(() => {
      if (/^\/(ko|en|zh)\/sitemap\/?$/.test(pathname)) {
        router.push(`/${next}/sitemap`);
      } else {
        router.refresh();
      }
    });
  }

  return (
    <div className="lang-switcher" aria-label="Language">
      {(LOCALES as Locale[]).map((code) => {
        const meta = LOCALE_META[code];
        const active = code === locale;
        return (
          <button
            key={code}
            type="button"
            onClick={() => setLocale(code)}
            title={meta.label}
            aria-label={meta.label}
            className={`lang-btn lang-btn-flag${active ? " active" : ""}`}
            aria-pressed={active}
            disabled={pending}
          >
            {code === "ko" && <FlagKo />}
            {code === "en" && <FlagUs clipId={`lang-us-${uid}`} />}
            {code === "zh" && <FlagCn clipId={`lang-cn-${uid}`} />}
          </button>
        );
      })}
    </div>
  );
}
