"use client";

import { useEffect, useState } from "react";

type Facility = {
  name: string;
  size: string;
  desc: string;
  image: string;
};

export function FacilityGallery({
  facilities,
  labels = { enlargeSuffix: "이미지 크게 보기", close: "닫기" },
}: {
  facilities: Facility[];
  labels?: { enlargeSuffix: string; close: string };
}) {
  const [active, setActive] = useState<Facility | null>(null);

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActive(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [active]);

  return (
    <>
      <div className="rd-fac-grid">
        {facilities.map((item) => (
          <article key={item.name} className="rd-fac-card">
            <button
              type="button"
              className="rd-fac-media"
              aria-label={`${item.name} ${labels.enlargeSuffix}`}
              onClick={() => setActive(item)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.image} alt={item.name} />
            </button>
            <div className="rd-fac-body">
              <p className="size">{item.size}</p>
              <h3>{item.name}</h3>
              <p>{item.desc}</p>
            </div>
          </article>
        ))}
      </div>

      {active && (
        <div
          className="rd-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={active.name}
          onClick={() => setActive(null)}
        >
          <button
            type="button"
            className="rd-lightbox-close"
            aria-label={labels.close}
            onClick={() => setActive(null)}
          >
            <span className="rd-lightbox-close-icon" aria-hidden="true">
              ×
            </span>
            <span className="rd-lightbox-close-text">{labels.close}</span>
          </button>
          <div
            className="rd-lightbox-panel"
            onClick={(e) => e.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={active.image} alt={active.name} />
          </div>
        </div>
      )}
    </>
  );
}
