"use client";

import { ColorSlider } from "@/components/admin/cms/ColorSlider";
import { FONT_OPTIONS } from "@/lib/font-options";
import {
  DEFAULT_VISUAL_STYLE,
  FONT_SIZES,
  type VisualStyle,
} from "@/lib/visual-style";

type Props = {
  value: VisualStyle;
  onChange: (next: VisualStyle) => void;
  imageLabel?: string;
};

export function VisualStyleToolbar({
  value,
  onChange,
  imageLabel = "이미지 URL",
}: Props) {
  function patch(partial: Partial<VisualStyle>) {
    onChange({ ...value, ...partial });
  }

  const textPicker = value.textColor || "";
  const bgPicker = value.backgroundColor || "";

  return (
    <div className="panel visual-style-toolbar">
      <h3 className="visual-style-toolbar-title">시각 스타일</h3>
      <div className="visual-style-grid">
        <div className="field">
          <label htmlFor="vs-font">글꼴</label>
          <select
            id="vs-font"
            value={value.fontFamily}
            onChange={(e) =>
              patch({
                fontFamily: e.target.value as VisualStyle["fontFamily"],
              })
            }
          >
            {FONT_OPTIONS.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="vs-size">글자 크기</label>
          <select
            id="vs-size"
            value={value.fontSize}
            onChange={(e) =>
              patch({ fontSize: e.target.value as VisualStyle["fontSize"] })
            }
          >
            {FONT_SIZES.map((size) => (
              <option key={size} value={size}>
                {size === "sm"
                  ? "작게"
                  : size === "md"
                    ? "보통"
                    : size === "lg"
                      ? "크게"
                      : "아주 크게"}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="vs-text-color">글자 색</label>
          <div className="visual-style-color-row">
            <ColorSlider
              id="vs-text-color"
              value={textPicker}
              onChange={(hex) => patch({ textColor: hex })}
            />
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => patch({ textColor: "" })}
            >
              기본
            </button>
          </div>
        </div>
        <div className="field">
          <label htmlFor="vs-bg-color">배경 색</label>
          <div className="visual-style-color-row">
            <ColorSlider
              id="vs-bg-color"
              value={bgPicker === "transparent" ? "" : bgPicker}
              onChange={(hex) => patch({ backgroundColor: hex })}
            />
            <button
              type="button"
              className={`btn btn-ghost btn-sm${
                value.backgroundColor === "transparent" ? " is-active" : ""
              }`}
              onClick={() => patch({ backgroundColor: "transparent" })}
            >
              투명
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => patch({ backgroundColor: "" })}
            >
              기본
            </button>
          </div>
        </div>
        <div className="field visual-style-image">
          <label htmlFor="vs-image">{imageLabel}</label>
          <input
            id="vs-image"
            type="url"
            placeholder="https://..."
            value={value.imageUrl}
            onChange={(e) => patch({ imageUrl: e.target.value })}
          />
        </div>
      </div>
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        onClick={() => onChange({ ...DEFAULT_VISUAL_STYLE })}
      >
        스타일 기본값
      </button>
    </div>
  );
}