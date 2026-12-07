"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import type { SmsKind } from "@/lib/sms-bytes";

type SmsPhonePreviewProps = {
  open: boolean;
  onClose: () => void;
  kind: SmsKind;
  subject: string;
  text: string;
  imageUrl?: string;
  overLimit?: boolean;
  subjectOver?: boolean;
  bytes: number;
  maxBytes: number;
};

function nowLabel() {
  const d = new Date();
  const h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, "0");
  const ampm = h < 12 ? "오전" : "오후";
  const hour12 = h % 12 || 12;
  return `${ampm} ${hour12}:${m}`;
}

export function SmsPhonePreview({
  open,
  onClose,
  kind,
  subject,
  text,
  imageUrl,
  overLimit,
  subjectOver,
  bytes,
  maxBytes,
}: SmsPhonePreviewProps) {
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  const trimmed = text.trim();
  const hasSubject = kind === "MMS" && subject.trim().length > 0;
  const hasImage = kind === "MMS" && Boolean(imageUrl);
  const empty = !trimmed && !hasSubject && !hasImage;
  const kindLabel =
    kind === "SMS" ? "SMS" : hasImage ? "MMS" : "LMS(장문)";

  return createPortal(
    <div
      className="admin-gallery-modal-backdrop sms-preview-backdrop"
      role="presentation"
      onClick={onClose}
    >
      <div
        className="admin-gallery-modal sms-preview-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sms-preview-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="admin-gallery-modal-title">
          <h2 id="sms-preview-title">발송 미리보기</h2>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            닫기
          </button>
        </div>

        <div className="sms-preview-modal-body">
          <p className="sms-preview-modal-meta">
            {kindLabel} · {bytes}/{maxBytes}바이트
            {overLimit || subjectOver ? " · 한도 초과" : ""}
          </p>

          <div className="sms-phone" aria-label="문자 메시지 미리보기">
            <div className="sms-phone-notch" aria-hidden />
            <div className="sms-phone-status" aria-hidden>
              <span>{nowLabel()}</span>
              <span>5G · 🔋</span>
            </div>
            <div className="sms-phone-appbar">
              <span className="sms-phone-appbar-title">문자</span>
              <span
                className={`sms-phone-badge sms-phone-badge--${kind.toLowerCase()}`}
              >
                {kindLabel}
              </span>
            </div>
            <div className="sms-phone-thread">
              <p className="sms-phone-sender">발신 · 장례식장</p>
              {empty ? (
                <div className="sms-phone-empty">
                  메시지 내용이 비어 있습니다.
                  <br />
                  본문·제목·이미지를 입력한 뒤 다시 확인해 주세요.
                </div>
              ) : (
                <div
                  className={`sms-bubble${overLimit || subjectOver ? " is-invalid" : ""}`}
                >
                  {hasImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={imageUrl} alt="" className="sms-bubble-image" />
                  ) : null}
                  {hasSubject ? (
                    <p className="sms-bubble-subject">{subject.trim()}</p>
                  ) : null}
                  {trimmed ? (
                    <p className="sms-bubble-text">{text}</p>
                  ) : hasImage || hasSubject ? (
                    <p className="sms-bubble-hint">본문이 비어 있습니다.</p>
                  ) : null}
                  <time className="sms-bubble-time">{nowLabel()}</time>
                </div>
              )}
            </div>
            <div className="sms-phone-home" aria-hidden />
          </div>

          <p className="sms-preview-note">
            통신사·기기에 따라 실제 화면은 조금 다를 수 있습니다.
            {kind === "MMS" && !hasImage
              ? " 이미지 없으면 장문(LMS)으로 발송됩니다."
              : ""}
          </p>
        </div>
      </div>
    </div>,
    document.body
  );
}
