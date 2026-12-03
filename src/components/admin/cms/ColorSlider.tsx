"use client";

type Props = {
  /** 현재 색 HEX (#rrggbb). ""이면 기본(미지정) 상태 */
  value: string;
  onChange: (hex: string) => void;
  id?: string;
};

/* HEX <-> HSL 변환 (무지개 슬라이더의 핸들 위치 계산용) */
function hexToHsl(hex: string): { h: number; s: number; l: number } | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
  else if (max === g) h = ((b - r) / d + 2) * 60;
  else h = ((r - g) / d + 4) * 60;
  return { h: Math.round(h), s, l };
}

function hslToHex(h: number, s: number, l: number): string {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const to = (v: number) =>
    Math.round((v + m) * 255)
      .toString(16)
      .padStart(2, "0");
  return `#${to(r)}${to(g)}${to(b)}`;
}

/**
 * 하이브리드 색상 선택기
 * - 무지개 막대 + 원형 핸들: 끌면 색상(Hue) 변경 (두 번째 이미지 형태)
 * - 옆 스와치: 클릭하면 기존 정밀 색상 선택기(OS 다이얼로그) 열림
 * - HEX 표시: 현재 색 확인 / 비어 있으면 "기본"
 */
export function ColorSlider({ value, onChange, id }: Props) {
  const trimmed = value.trim();
  const hsl = trimmed ? hexToHsl(trimmed) : null;
  const hue = hsl ? hsl.h : 0;
  const displayHex = trimmed ? trimmed.toUpperCase() : "기본";
  const swatchValue = trimmed || "#ffffff";

  function handleHueChange(nextHue: number) {
    // 기본/무채색(흰·검)에서 슬라이더를 끌면 바로 보이는 색으로 시작
    if (!hsl) {
      onChange(hslToHex(nextHue, 0.8, 0.5));
      return;
    }
    let { s, l } = hsl;
    if (s < 0.2) s = 0.85;
    if (l >= 0.95) l = 0.5;
    if (l <= 0.05) l = 0.5;
    onChange(hslToHex(nextHue, s, l));
  }

  return (
    <div className="color-slider">
      <input
        id={id}
        type="range"
        className="color-slider-range"
        min={0}
        max={360}
        step={1}
        value={hue}
        aria-label="색상 선택"
        onChange={(e) => handleHueChange(Number(e.target.value))}
        style={{ "--thumb-color": swatchValue } as React.CSSProperties}
      />
      <div className="color-slider-meta">
        <span className="color-slider-hex">{displayHex}</span>
        <label
          className="color-slider-swatch"
          title="정밀 색상 선택"
          style={{ backgroundColor: swatchValue }}
        >
          <input
            type="color"
            value={swatchValue}
            aria-label="정밀 색상 선택"
            onChange={(e) => onChange(e.target.value)}
          />
        </label>
      </div>
    </div>
  );
}