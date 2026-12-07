"use client";

import { useEffect, useState } from "react";

type Facility = {
  name: string;
  size: string;
  desc: string;
  image: string;
};

const FACILITY_ENLARGE_MQ = "(min-width: 768px)";

export function FacilityGallery({
  facilities,
  labels = { enlargeSuffix: "이미지 크게 보기", close: "닫기" },
}: {
  facilities: Facility[];
  labels?: { enlargeSuffix: string; close: string };
}) {
  const [active, setActive] = useState<Facility | null>(null);
  const [enlargeEnabled, setEnlargeEnabled] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia(FACILITY_ENLARGE_MQ);
    const sync = () => setEnlargeEnabled(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!enlargeEnabled) setActive(null);
  }, [enlargeEnabled]);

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
        {facilities.map((item) => {
          const media = (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.image} alt={item.name} />
            </>
          );
          return (
          <article key={item.name} className="rd-fac-card">
            {enlargeEnabled ? (
              <button
                type="button"
                className="rd-fac-media"
                aria-label={`${item.name} ${labels.enlargeSuffix}`}
                onClick={() => setActive(item)}
              >
                {media}
              </button>
            ) : (
              <div className="rd-fac-media rd-fac-media--static">{media}</div>
            )}
            <div className="rd-fac-body">
              <p className="size">{item.size}</p>
              <h3>{item.name}</h3>
              <p>{item.desc}</p>
            </div>
          </article>
          );
        })}
      </div>

      {enlargeEnabled && active && (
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
