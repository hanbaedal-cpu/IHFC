"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { LOCALE_META, type Locale } from "@/lib/i18n/types";

export function LanguageSwitcher({ locale }: { locale: Locale }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  async function setLocale(next: Locale) {
    if (next === locale || pending) return;
    await fetch("/api/locale", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ locale: next }),
    });
    startTransition(() => router.refresh());
  }

  return (
    <div className="lang-switcher" aria-label="Language">
      {(Object.keys(LOCALE_META) as Locale[]).map((code) => {
        const meta = LOCALE_META[code];
        const active = code === locale;
        return (
          <button
            key={code}
            type="button"
            onClick={() => setLocale(code)}
            title={meta.label}
            aria-label={meta.label}
            className={`lang-btn lang-btn-flag lang-btn--${code}${active ? " active" : ""}`}
            aria-pressed={active}
            disabled={pending}
          >
            <span className="lang-flag" aria-hidden />
          </button>
        );
      })}
    </div>
  );
}
