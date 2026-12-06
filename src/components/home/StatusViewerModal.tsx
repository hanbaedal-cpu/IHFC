"use client";

import { useEffect, useId } from "react";
import { createPortal } from "react-dom";
import { t } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/types";
import { StatusViewerMemorialCard } from "@/components/home/StatusViewerMemorialCard";

export type StatusViewerRoom = {
  id: string;
  roomName: string;
  deceasedName: string;
  hostName: string;
  burialPlace?: string;
  deceasedPhotoUrl?: string;
  familyText?: string;
  /** 입실 */
  startAt?: Date | string | null;
  /** 입관 (공개 리스트·모달의 첫 시각) */
  encoffinAt?: Date | string | null;
  farewellAt?: Date | string | null;
  endAt?: Date | string | null;
  isPast?: boolean;
};

export function StatusViewerModal({
  room,
  locale = "ko",
  siteName,
  onClose,
}: {
  room: StatusViewerRoom;
  locale?: Locale;
  siteName?: string;
  onClose: () => void;
}) {
  const titleId = useId();
  const canPortal = typeof document !== "undefined";

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  if (!canPortal) return null;

  return createPortal(
    <div
      className="fv-modal-backdrop"
      role="presentation"
      onClick={onClose}
    >
      <div
        className="fv-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="fv-modal-close"
          aria-label={t(locale, "status.close")}
          onClick={onClose}
        >
          ×
        </button>
        <StatusViewerMemorialCard
          room={room}
          locale={locale}
          siteName={siteName}
          titleId={titleId}
        />
      </div>
    </div>,
    document.body
  );
}