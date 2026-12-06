import type { CSSProperties } from "react";
import { z } from "zod";
import { FONT_FAMILY_IDS, fontFamilyStack } from "@/lib/font-options";

export const FONT_FAMILIES = FONT_FAMILY_IDS as unknown as readonly [
  "noto-sans",
  "noto-serif",
  string,
  ...string[]
];
export const FONT_SIZES = ["sm", "md", "lg", "xl"] as const;

export type FontFamily = string;
export type FontSize = (typeof FONT_SIZES)[number];

export type VisualStyle = {
  fontFamily: FontFamily;
  fontSize: FontSize;
  textColor: string;
  backgroundColor: string;
  imageUrl: string;
  /** 강조(굵게) 여부 */
  emphasis: boolean;
  /** 히어로 그라데이션(마스크) 시작 색 */
  heroMaskColor: string;
  /** 히어로 그라데이션 농도 0~100 */
  heroMaskOpacity: number;
  /** 히어로 그라데이션 투명 종료 위치 0~100 */
  heroMaskEnd: number;
};

export const DEFAULT_VISUAL_STYLE: VisualStyle = {
  fontFamily: "noto-sans",
  fontSize: "md",
  textColor: "",
  backgroundColor: "",
  imageUrl: "",
  emphasis: false,
  heroMaskColor: "#f3f5f3",
  heroMaskOpacity: 95,
  heroMaskEnd: 78,
};

const hexColor = z
  .string()
  .regex(/^#([0-9A-Fa-f]{6})$/)
  .or(z.literal(""));

const backgroundColor = hexColor.or(z.literal("transparent"));

export const visualStyleZodShape = {
  fontFamily: z.enum(FONT_FAMILIES).optional(),
  fontSize: z.enum(FONT_SIZES).optional(),
  textColor: hexColor.optional(),
  backgroundColor: backgroundColor.optional(),
  imageUrl: z.string().max(2000).optional(),
  emphasis: z.boolean().optional(),
  heroMaskColor: hexColor.optional(),
  heroMaskOpacity: z.number().min(0).max(100).optional(),
  heroMaskEnd: z.number().min(0).max(100).optional(),
};

export const heroImageUrlZod = z.string().max(2000).optional();

export function pickVisualStyle(
  source: Record<string, unknown> | null | undefined
): VisualStyle {
  if (!source) return { ...DEFAULT_VISUAL_STYLE };
  const fontFamily = FONT_FAMILIES.includes(source.fontFamily as FontFamily)
    ? (source.fontFamily as FontFamily)
    : DEFAULT_VISUAL_STYLE.fontFamily;
  const fontSize = FONT_SIZES.includes(source.fontSize as FontSize)
    ? (source.fontSize as FontSize)
    : DEFAULT_VISUAL_STYLE.fontSize;
  return {
    fontFamily,
    fontSize,
    textColor: typeof source.textColor === "string" ? source.textColor : "",
    backgroundColor:
      typeof source.backgroundColor === "string" ? source.backgroundColor : "",
    imageUrl: typeof source.imageUrl === "string" ? source.imageUrl : "",
    emphasis: source.emphasis === true,
    heroMaskColor:
      typeof source.heroMaskColor === "string" && source.heroMaskColor
        ? source.heroMaskColor
        : DEFAULT_VISUAL_STYLE.heroMaskColor,
    heroMaskOpacity:
      typeof source.heroMaskOpacity === "number"
        ? source.heroMaskOpacity
        : DEFAULT_VISUAL_STYLE.heroMaskOpacity,
    heroMaskEnd:
      typeof source.heroMaskEnd === "number"
        ? source.heroMaskEnd
        : DEFAULT_VISUAL_STYLE.heroMaskEnd,
  };
}

const FONT_SIZE_REM: Record<FontSize, string> = {
  sm: "0.92rem",
  md: "1rem",
  lg: "1.12rem",
  xl: "1.28rem",
};

export function buildVisualStyle(style: Partial<VisualStyle>): CSSProperties {
  const out: CSSProperties = {};
  if (style.fontFamily) {
    out.fontFamily = fontFamilyStack(style.fontFamily);
  }
  if (style.textColor) out.color = style.textColor;
  if (style.backgroundColor) out.backgroundColor = style.backgroundColor;
  if (style.fontSize && FONT_SIZE_REM[style.fontSize]) {
    out.fontSize = FONT_SIZE_REM[style.fontSize];
  }
  if (style.emphasis) out.fontWeight = 700;
  return out;
}

/** 히어로 이미지 위 그라데이션 마스크 스타일 (왼쪽 → 투명) */
export function buildHeroMaskStyle(
  style: Partial<VisualStyle>
): CSSProperties {
  const color = style.heroMaskColor || DEFAULT_VISUAL_STYLE.heroMaskColor;
  const opacity =
    typeof style.heroMaskOpacity === "number"
      ? style.heroMaskOpacity
      : DEFAULT_VISUAL_STYLE.heroMaskOpacity;
  const end =
    typeof style.heroMaskEnd === "number"
      ? style.heroMaskEnd
      : DEFAULT_VISUAL_STYLE.heroMaskEnd;
  if (opacity <= 0) return { background: "transparent" };
  const hex = color.replace("#", "");
  const r = parseInt(hex.slice(0, 2) || "f3", 16);
  const g = parseInt(hex.slice(2, 4) || "f5", 16);
  const b = parseInt(hex.slice(4, 6) || "f3", 16);
  const a = Math.min(1, Math.max(0, opacity / 100));
  return {
    background: `linear-gradient(90deg, ${color} 0%, rgba(${r}, ${g}, ${b}, ${
      a * 0.92
    }) 45%, rgba(${r}, ${g}, ${b}, 0) ${end}%)`,
  };
}