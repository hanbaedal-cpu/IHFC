import type { CSSProperties } from "react";
import { z } from "zod";
import type { FontFamily } from "@/lib/visual-style";
import { FONT_FAMILIES } from "@/lib/visual-style";

const hexColor = z
  .string()
  .regex(/^#([0-9A-Fa-f]{6})$/)
  .or(z.literal(""));

export type CmsSlotStyle = {
  fontFamily?: FontFamily;
  fontSizePercent?: number;
  textColor?: string;
  backgroundColor?: string;
  /** 강조(굵게) 여부 */
  emphasis?: boolean;
};

export const cmsSlotStyleZod = z.object({
  fontFamily: z.enum(FONT_FAMILIES).optional(),
  fontSizePercent: z.number().min(50).max(200).optional(),
  textColor: hexColor.optional(),
  backgroundColor: hexColor.optional(),
  emphasis: z.boolean().optional(),
});

export const cmsSlotStylesZod = z.record(z.string(), cmsSlotStyleZod).optional();

export function pickSlotStyles(
  source: Record<string, unknown> | null | undefined
): Record<string, CmsSlotStyle> {
  const raw = source?.slotStyles;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: Record<string, CmsSlotStyle> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (!value || typeof value !== "object") continue;
    const parsed = cmsSlotStyleZod.safeParse(value);
    if (parsed.success) out[key] = parsed.data;
  }
  return out;
}

export function getSlotStyle(
  map: Record<string, CmsSlotStyle>,
  slotId: string
): CmsSlotStyle {
  return map[slotId] ?? {};
}

export function buildCmsSlotStyle(
  style: Partial<CmsSlotStyle>,
  opts?: { paddingBg?: boolean }
): CSSProperties {
  const out: CSSProperties = {};
  if (style.fontFamily === "noto-serif") {
    out.fontFamily = "var(--font-display), serif";
  } else if (style.fontFamily === "noto-sans") {
    out.fontFamily = "var(--font-body), sans-serif";
  }
  if (style.textColor) out.color = style.textColor;
  if (style.backgroundColor) {
    out.backgroundColor = style.backgroundColor;
    if (opts?.paddingBg) {
      out.padding = "0.15rem 0.35rem";
      out.borderRadius = "0.25rem";
    }
  }
  if (style.fontSizePercent && style.fontSizePercent !== 100) {
    out.fontSize = `${style.fontSizePercent}%`;
  }
  if (style.emphasis) out.fontWeight = 700;
  return out;
}

export function fontFamilyLabel(family: FontFamily | undefined) {
  return family === "noto-serif" ? "명조" : "고딕";
}