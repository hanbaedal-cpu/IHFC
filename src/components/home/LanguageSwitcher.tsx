"use client";

import { usePathname, useRouter } from "next/navigation";
import { useId, useTransition } from "react";
import { LOCALE_META, LOCALES, type Locale } from "@/lib/i18n/types";

/** 사각형 국기 viewBox (3:2) */
const FLAG_RX = 1.5;

/** 태극기 사괘: s=양(실선), b=음(끊긴 선) */
function FlagKoTrigram({
  pattern,
  transform,
}: {
  pattern: Array<"s" | "b">;
  transform: string;
}) {
  const ys = [-1.32, 0, 1.32];
  return (
    <g
      transform={transform}
      stroke="#0a0a0a"
      strokeWidth="0.7"
      strokeLinecap="butt"
    >
      {pattern.map((kind, index) =>
        kind === "s" ? (
          <line
            key={index}
            x1="-2.05"
            y1={ys[index]}
            x2="2.05"
            y2={ys[index]}
          />
        ) : (
          <g key={index}>
            <line
              x1="-2.05"
              y1={ys[index]}
              x2="-0.38"
              y2={ys[index]}
            />
            <line
              x1="0.38"
              y1={ys[index]}
              x2="2.05"
              y2={ys[index]}
            />
          </g>
        )
      )}
    </g>
  );
}

function FlagKo({ clipId }: { clipId: string }) {
  return (
    <svg viewBox="0 0 24 16" aria-hidden="true" className="lang-flag-svg">
      <defs>
        <clipPath id={clipId}>
          <rect width="24" height="16" rx={FLAG_RX} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect width="24" height="16" fill="#fff" />
        {/* 태극: 위 홍 / 아래 청, 깃발 대각에 맞게 회전 */}
        <g transform="translate(12 8) rotate(-33)">
          <circle r="3.2" fill="#CD2E3A" />
          <path
            d="M0 3.2A3.2 3.2 0 0 1 0-3.2A1.6 1.6 0 0 1 0 0A1.6 1.6 0 0 0 0 3.2Z"
            fill="#0047A0"
          />
        </g>
        {/* 건(☰) 좌상 · 곤(☷) 우하 · 감(☵) 우상 · 이(☲) 좌하 */}
        <FlagKoTrigram
          pattern={["s", "s", "s"]}
          transform="translate(5.15 3.55) rotate(-55)"
        />
        <FlagKoTrigram
          pattern={["b", "b", "b"]}
          transform="translate(18.85 12.45) rotate(-55)"
        />
        <FlagKoTrigram
          pattern={["b", "s", "b"]}
          transform="translate(18.85 3.55) rotate(55)"
        />
        <FlagKoTrigram
          pattern={["s", "b", "s"]}
          transform="translate(5.15 12.45) rotate(55)"
        />
      </g>
    </svg>
  );
}

function FlagUs({ clipId }: { clipId: string }) {
  return (
    <svg viewBox="0 0 24 16" aria-hidden="true" className="lang-flag-svg">
      <defs>
        <clipPath id={clipId}>
          <rect width="24" height="16" rx={FLAG_RX} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect width="24" height="16" fill="#B22234" />
        <path
          fill="#fff"
          d="M0 1.78h24v1.45H0zm0 2.9h24v1.45H0zm0 2.9h24v1.45H0zm0 2.9h24v1.45H0z"
        />
        <rect width="10.2" height="8.55" fill="#3C3B6E" />
        <g fill="#fff">
          <circle cx="1.9" cy="1.55" r="0.45" />
          <circle cx="4" cy="1.55" r="0.45" />
          <circle cx="6.1" cy="1.55" r="0.45" />
          <circle cx="8.2" cy="1.55" r="0.45" />
          <circle cx="2.95" cy="3.1" r="0.45" />
          <circle cx="5.05" cy="3.1" r="0.45" />
          <circle cx="7.15" cy="3.1" r="0.45" />
          <circle cx="1.9" cy="4.65" r="0.45" />
          <circle cx="4" cy="4.65" r="0.45" />
          <circle cx="6.1" cy="4.65" r="0.45" />
          <circle cx="8.2" cy="4.65" r="0.45" />
          <circle cx="2.95" cy="6.2" r="0.45" />
          <circle cx="5.05" cy="6.2" r="0.45" />
          <circle cx="7.15" cy="6.2" r="0.45" />
          <circle cx="1.9" cy="7.7" r="0.45" />
          <circle cx="4" cy="7.7" r="0.45" />
          <circle cx="6.1" cy="7.7" r="0.45" />
          <circle cx="8.2" cy="7.7" r="0.45" />
        </g>
      </g>
    </svg>
  );
}

function FlagCn({ clipId }: { clipId: string }) {
  return (
    <svg viewBox="0 0 24 16" aria-hidden="true" className="lang-flag-svg">
      <defs>
        <clipPath id={clipId}>
          <rect width="24" height="16" rx={FLAG_RX} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect width="24" height="16" fill="#DE2910" />
        <polygon
          fill="#FFDE00"
          points="5.1,2.2 5.75,4.15 7.9,4.15 6.15,5.35 6.8,7.3 5.1,6.1 3.4,7.3 4.05,5.35 2.3,4.15 4.45,4.15"
        />
        <g fill="#FFDE00">
          <circle cx="10.6" cy="2.6" r="0.55" />
          <circle cx="12.3" cy="4" r="0.55" />
          <circle cx="12.3" cy="5.9" r="0.55" />
          <circle cx="10.6" cy="7.3" r="0.55" />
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
            {code === "ko" && <FlagKo clipId={`lang-ko-${uid}`} />}
            {code === "en" && <FlagUs clipId={`lang-us-${uid}`} />}
            {code === "zh" && <FlagCn clipId={`lang-cn-${uid}`} />}
          </button>
        );
      })}
    </div>
  );
}
