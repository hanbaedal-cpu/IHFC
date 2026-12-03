"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { FONT_OPTIONS } from "@/lib/font-options";

type Props = {
  open: boolean;
  currentId: string | undefined;
  onClose: () => void;
  onPick: (id: string) => void;
};

/**
 * 글자 폰트 선택 모달.
 * 패널(aside) 안에 두면 sticky/overflow에 잘리거나 뒤에 가려져
 * 선택할 수 없으므로, body 포털로 맨 앞에 우측에 띄웁니다.
 * 각 항목은 해당 폰트로 미리보기(가나다라마…)를 표시합니다.
 */
export function FontPickerModal({ open, currentId, onClose, onPick }: Props) {
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const current = currentId || "noto-sans";

  return createPortal(
    <div
      className="cms-gallery-modal-backdrop font-picker-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="글자 폰트 선택"
      onClick={onClose}
    >
      <div
        className="cms-gallery-modal font-picker-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="font-picker-head">
          <h3>글자 폰트 선택</h3>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            aria-label="닫기"
          >
            닫기
          </button>
        </div>
        <p className="font-picker-note">
          중국어는 현재 명조(Noto Serif SC), 영어는 Times New Roman으로
          고정됩니다. 선택한 폰트는 한국어에만 적용됩니다.
        </p>
        <ul className="font-picker-list">
          {FONT_OPTIONS.map((option) => {
            const selected = option.id === current;
            return (
              <li key={option.id}>
                <button
                  type="button"
                  className={`font-picker-item${selected ? " is-selected" : ""}`}
                  aria-pressed={selected}
                  onClick={() => {
                    onPick(option.id);
                    onClose();
                  }}
                >
                  <span
                    className="font-picker-preview"
                    style={{ fontFamily: option.stack }}
                  >
                    {option.label}
                  </span>
                  <span className="font-picker-sample">가나다라마 123</span>
                  {selected && <span className="font-picker-check">✓</span>}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>,
    document.body
  );
}