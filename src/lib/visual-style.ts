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
};

export const DEFAULT_VISUAL_STYLE: VisualStyle = {
  fontFamily: "noto-sans",
  fontSize: "md",
  textColor: "",
  backgroundColor: "",
  imageUrl: "",
  emphasis: false,
};

const hexColor = z
  .string()
  .regex(/^#([0-9A-Fa-f]{6})$/)
  .or(z.literal(""));

export const visualStyleZodShape = {
  fontFamily: z.enum(FONT_FAMILIES).optional(),
  fontSize: z.enum(FONT_SIZES).optional(),
  textColor: hexColor.optional(),
  backgroundColor: hexColor.optional(),
  imageUrl: z.string().max(2000).optional(),
  emphasis: z.boolean().optional(),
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