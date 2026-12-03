"use client";

import { useState } from "react";
import { ColorSlider } from "@/components/admin/cms/ColorSlider";
import { FontPickerModal } from "@/components/admin/cms/FontPickerModal";
import { GalleryPickerModal } from "@/components/admin/cms/GalleryPickerModal";
import { fontFamilyStack } from "@/lib/font-options";
import type { CmsSlotDef } from "@/lib/cms-slots";
import {
  buildCmsSlotStyle,
  fontFamilyLabel,
  getSlotStyle,
  type CmsSlotStyle,
} from "@/lib/cms-slot-style";
import type { FontFamily } from "@/lib/visual-style";

type Props = {
  pathLabel: string;
  slots: CmsSlotDef[];
  activeSlotId: string;
  onSelectSlot: (id: string) => void;
  slotStyles: Record<string, CmsSlotStyle>;
  onSlotStylesChange: (next: Record<string, CmsSlotStyle>) => void;
  textValue: string;
  onTextChange: (value: string) => void;
  imageUrl: string;
  onImageUrlChange: (url: string) => void;
  blockStyle: CmsSlotStyle;
  onBlockStyleChange: (next: CmsSlotStyle) => void;
  onSave: () => void;
  saving?: boolean;
  message?: string;
  extraActions?: React.ReactNode;
};

export function CmsSlotPanel({
  pathLabel,
  slots,
  activeSlotId,
  onSelectSlot,
  slotStyles,
  onSlotStylesChange,
  textValue,
  onTextChange,
  imageUrl,
  onImageUrlChange,
  blockStyle,
  onBlockStyleChange,
  onSave,
  saving,
  message,
  extraActions,
}: Props) {
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [fontPickerOpen, setFontPickerOpen] = useState(false);
  const active = slots.find((s) => s.id === activeSlotId) ?? slots[0];
  const activeStyle = active?.kind === "style"
    ? blockStyle
    : getSlotStyle(slotStyles, activeSlotId);

  function patchActiveStyle(partial: Partial<CmsSlotStyle>) {
    if (active?.kind === "style") {
      onBlockStyleChange({ ...blockStyle, ...partial });
      return;
    }
    onSlotStylesChange({
      ...slotStyles,
      [activeSlotId]: { ...getSlotStyle(slotStyles, activeSlotId), ...partial },
    });
  }

  function pickFont(id: FontFamily) {
    patchActiveStyle({ fontFamily: id });
  }

  function stepSize(delta: number) {
    const current = activeStyle.fontSizePercent ?? 100;
    const next = Math.min(200, Math.max(50, current + delta));
    patchActiveStyle({ fontSizePercent: next });
  }

  const percent = activeStyle.fontSizePercent ?? 100;

  const showText = active?.kind === "text";
  const showImage = active?.kind === "image";
  const showStyle =
    active?.kind === "style" ||
    active?.kind === "text" ||
    active?.kind === "image";

  return (
    <aside className="cms-slot-panel" aria-label="슬롯 편집">
      <div className="cms-slot-panel-head">
        <h2>슬롯 편집</h2>
        <code className="cms-slot-path">{pathLabel}</code>
      </div>

      {message && <div className="msg ok cms-slot-msg">{message}</div>}

      {showImage && (
        <div className="cms-slot-block">
          <button
            type="button"
            className="btn btn-primary cms-slot-img-btn"
            onClick={() => setGalleryOpen(true)}
          >
            갤러리에서 이미지 선택
          </button>
          <p className="cms-slot-img-path" title={imageUrl}>
            {imageUrl || "(기본 이미지)"}
          </p>
          <GalleryPickerModal
            open={galleryOpen}
            onClose={() => setGalleryOpen(false)}
            currentUrl={imageUrl}
            onPick={onImageUrlChange}
          />
        </div>
      )}

      <div className="field cms-slot-picker">
        <label htmlFor="cms-slot-select">편집 슬롯</label>
        <select
          id="cms-slot-select"
          value={activeSlotId}
          onChange={(e) => onSelectSlot(e.target.value)}
        >
          {slots.map((slot) => (
            <option key={slot.id} value={slot.id}>
              {slot.label}
            </option>
          ))}
        </select>
      </div>

      {showStyle && (
        <>
          <button
            type="button"
            className="cms-slot-chip"
            onClick={() => setFontPickerOpen(true)}
            style={{ fontFamily: fontFamilyStack(activeStyle.fontFamily) }}
          >
            글자 폰트 ({fontFamilyLabel(activeStyle.fontFamily)})
          </button>
          <FontPickerModal
            open={fontPickerOpen}
            currentId={activeStyle.fontFamily}
            onClose={() => setFontPickerOpen(false)}
            onPick={pickFont}
          />
          <div className="cms-slot-emphasis">
            <span>강조</span>
            <div className="cms-slot-toggle" role="group" aria-label="강조">
              <button
                type="button"
                className={activeStyle.emphasis ? "" : "is-active"}
                aria-pressed={!activeStyle.emphasis}
                onClick={() => patchActiveStyle({ emphasis: false })}
              >
                보통
              </button>
              <button
                type="button"
                className={activeStyle.emphasis ? "is-active" : ""}
                aria-pressed={!!activeStyle.emphasis}
                onClick={() => patchActiveStyle({ emphasis: true })}
              >
                강조
              </button>
            </div>
          </div>
          <div className="cms-slot-size">
            <span>글자 크기</span>
            <div className="cms-slot-size-step">
              <button type="button" aria-label="작게" onClick={() => stepSize(-5)}>
                −
              </button>
              <strong>{percent}%</strong>
              <button type="button" aria-label="크게" onClick={() => stepSize(5)}>
                +
              </button>
            </div>
          </div>
          <div className="field cms-slot-color">
            <label>글자 색</label>
            <ColorSlider
              value={activeStyle.textColor || ""}
              onChange={(hex) => patchActiveStyle({ textColor: hex })}
            />
          </div>
          <div className="field cms-slot-color">
            <label>배경색</label>
            <ColorSlider
              value={activeStyle.backgroundColor || ""}
              onChange={(hex) =>
                patchActiveStyle({ backgroundColor: hex })
              }
            />
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => patchActiveStyle({ backgroundColor: "" })}
            >
              초기화
            </button>
          </div>
        </>
      )}

      {showText && (
        <div className="field cms-slot-content">
          <label>내용</label>
          <textarea
            rows={active?.multiline ? 6 : 3}
            value={textValue}
            onChange={(e) => onTextChange(e.target.value)}
            style={buildCmsSlotStyle(activeStyle)}
          />
        </div>
      )}

      {extraActions}

      <button
        type="button"
        className="btn btn-primary cms-slot-save"
        disabled={saving}
        onClick={onSave}
      >
        {saving ? "저장 중…" : "저장"}
      </button>
    </aside>
  );
}