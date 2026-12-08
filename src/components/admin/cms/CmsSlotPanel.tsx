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
  messageError?: boolean;
  /** 이미지 등 선택 후 아직 저장 전 */
  pendingSave?: boolean;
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
  messageError,
  pendingSave,
  extraActions,
}: Props) {
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [fontPickerOpen, setFontPickerOpen] = useState(false);
  const active = slots.find((s) => s.id === activeSlotId) ?? slots[0];
  // 상담 카드는 블록(visual) 스타일이 아니라 슬롯 스타일로 저장합니다.
  const isCardStyleSlot = active?.id === "consultCard";
  const activeStyle =
    active?.kind === "style" && !isCardStyleSlot
      ? blockStyle
      : getSlotStyle(slotStyles, activeSlotId);

  function patchActiveStyle(partial: Partial<CmsSlotStyle>) {
    if (active?.kind === "style" && !isCardStyleSlot) {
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
    <aside id="cms-slot-panel" className="cms-slot-panel" aria-label="슬롯 편집">
      <div className="cms-slot-panel-head">
        <h2>슬롯 편집</h2>
        <code className="cms-slot-path">{pathLabel}</code>
      </div>

      {message && (
        <div className={`msg ${messageError ? "err" : "ok"} cms-slot-msg`}>
          {message}
        </div>
      )}
      {!message && pendingSave && (
        <div className="msg ok cms-slot-msg">
          변경 사항이 있습니다. 「저장」을 눌러 반영하세요.
        </div>
      )}

      {showImage && (
        <div className="cms-slot-block">
          <button
            type="button"
            className="btn btn-primary cms-slot-img-btn"
            onClick={() => setGalleryOpen(true)}
          >
            갤러리에서 이미지 선택
          </button>
          <p className="cms-slot-hint">
            홈페이지관리에서는 갤러리 이미지만 사용합니다. 새 이미지는 업무관리 →
            갤러리에서 먼저 등록하세요. 선택 후 반드시 「저장」을 누르세요.
          </p>
          <p className="cms-slot-img-path" title={imageUrl}>
            {imageUrl || "(기본 이미지)"}
          </p>
          {activeSlotId === "heroImage" && (
            <button
              type="button"
              className="btn btn-ghost btn-sm cms-slot-mask-jump"
              onClick={() => onSelectSlot("heroMask")}
            >
              히어로 그라데이션 편집 →
            </button>
          )}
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

      {/* 내용 입력은 스타일 조절보다 먼저 보이도록 슬롯 선택 바로 아래에 둡니다 */}
      {showText && (
        <div className="field cms-slot-content">
          <label>내용</label>
          <textarea
            rows={active?.multiline ? 6 : 3}
            value={textValue}
            onChange={(e) => onTextChange(e.target.value)}
            style={buildCmsSlotStyle(activeStyle)}
          />
          {active?.multiline && (
            <p className="cms-slot-hint">Enter를 누르면 줄바꿈됩니다.</p>
          )}
        </div>
      )}

      {showStyle && activeSlotId === "heroMask" && (
        <div className="cms-slot-mask">
          <p className="cms-slot-hint">
            히어로 배경 위 왼쪽→오른쪽 그라데이션입니다. 색·농도·투명 종료 위치를
            조절하세요.
          </p>
          <div className="cms-slot-mask-presets" role="group" aria-label="그라데이션 프리셋">
            <button
              type="button"
              onClick={() =>
                patchActiveStyle({
                  heroMaskColor: "#f3f5f3",
                  heroMaskOpacity: 0,
                  heroMaskEnd: 78,
                })
              }
            >
              없음
            </button>
            <button
              type="button"
              onClick={() =>
                patchActiveStyle({
                  heroMaskColor: "#f3f5f3",
                  heroMaskOpacity: 95,
                  heroMaskEnd: 78,
                })
              }
            >
              밝은 왼쪽
            </button>
            <button
              type="button"
              onClick={() =>
                patchActiveStyle({
                  heroMaskColor: "#0f2a22",
                  heroMaskOpacity: 88,
                  heroMaskEnd: 78,
                })
              }
            >
              어두운 왼쪽
            </button>
            <button
              type="button"
              onClick={() =>
                patchActiveStyle({
                  heroMaskColor: "#f3f5f3",
                  heroMaskOpacity: 55,
                  heroMaskEnd: 65,
                })
              }
            >
              연한 왼쪽
            </button>
          </div>
          <div className="field cms-slot-color">
            <label>그라데이션 색</label>
            <ColorSlider
              value={activeStyle.heroMaskColor || "#f3f5f3"}
              onChange={(hex) => patchActiveStyle({ heroMaskColor: hex })}
            />
          </div>
          <div className="cms-slot-mask-row">
            <label htmlFor="cms-mask-opacity">
              농도 <strong>{activeStyle.heroMaskOpacity ?? 95}%</strong>
            </label>
            <input
              id="cms-mask-opacity"
              type="range"
              min={0}
              max={100}
              value={activeStyle.heroMaskOpacity ?? 95}
              onChange={(e) =>
                patchActiveStyle({ heroMaskOpacity: Number(e.target.value) })
              }
            />
          </div>
          <div className="cms-slot-mask-row">
            <label htmlFor="cms-mask-end">
              투명 종료 위치 <strong>{activeStyle.heroMaskEnd ?? 78}%</strong>
            </label>
            <input
              id="cms-mask-end"
              type="range"
              min={30}
              max={100}
              value={activeStyle.heroMaskEnd ?? 78}
              onChange={(e) =>
                patchActiveStyle({ heroMaskEnd: Number(e.target.value) })
              }
            />
          </div>
        </div>
      )}

      {showStyle && activeSlotId !== "heroMask" && (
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
            <div className="cms-slot-color-row">
              <ColorSlider
                value={
                  activeStyle.backgroundColor === "transparent"
                    ? ""
                    : activeStyle.backgroundColor || ""
                }
                onChange={(hex) =>
                  patchActiveStyle({ backgroundColor: hex })
                }
              />
              <button
                type="button"
                className={`btn btn-ghost btn-sm${
                  activeStyle.backgroundColor === "transparent" ? " is-active" : ""
                }`}
                onClick={() =>
                  patchActiveStyle({ backgroundColor: "transparent" })
                }
              >
                투명
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => patchActiveStyle({ backgroundColor: "" })}
              >
                초기화
              </button>
            </div>
          </div>
        </>
      )}

      {extraActions}

      <div className="cms-slot-save-bar">
        {pendingSave ? (
          <p className="cms-slot-save-hint">저장하지 않으면 반영되지 않습니다.</p>
        ) : null}
        <button
          type="button"
          className="btn btn-primary cms-slot-save"
          disabled={saving}
          onClick={onSave}
        >
          {saving ? "저장 중…" : pendingSave ? "저장 (변경 있음)" : "저장"}
        </button>
      </div>
    </aside>
  );
}