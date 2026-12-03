import { ABOUT_IMAGE_LOCAL } from "@/lib/site-content";
import { getManagePreviewImage } from "@/lib/sitemap";
import {
  buildCmsSlotStyle,
  getSlotStyle,
  pickSlotStyles,
  type CmsSlotStyle,
} from "@/lib/cms-slot-style";
import { buildVisualStyle, pickVisualStyle, type VisualStyle } from "@/lib/visual-style";
import type { CSSProperties } from "react";

type PageLike = Record<string, unknown> & { key?: string };

export function resolvePageImageUrl(
  page: PageLike,
  key: string,
  settings?: PageLike | null
): string {
  const visual = pickVisualStyle(page);
  if (visual.imageUrl) return visual.imageUrl;
  if (key === "about") {
    // 전용 페이지가 사진을 지정하지 않다면 홈페이지 편집기(settings)를 따름
    const settingsImage =
      settings && typeof settings.aboutImageUrl === "string"
        ? settings.aboutImageUrl
        : "";
    if (settingsImage) return settingsImage;
    return ABOUT_IMAGE_LOCAL;
  }
  return getManagePreviewImage(key);
}

export function pageTextBlockStyle(page: PageLike): CSSProperties {
  const visual = pickVisualStyle(page);
  const percent =
    typeof page.fontSizePercent === "number" ? page.fontSizePercent : 100;
  const base = buildVisualStyle(visual);
  if (percent !== 100) base.fontSize = `${percent}%`;
  if (visual.backgroundColor) {
    base.padding = "1rem 1.15rem";
    base.borderRadius = "0.65rem";
  }
  return base;
}

export function pageSlotInlineStyle(
  page: PageLike,
  slotId: string
): CSSProperties {
  const map = pickSlotStyles(page);
  return buildCmsSlotStyle(getSlotStyle(map, slotId), { paddingBg: true });
}

/** 오시는길 요소 스타일 (예전 title/body 슬롯 스타일을 locTitle/locLead가 이어받음) */
export function locationSlotInlineStyle(
  map: Record<string, CmsSlotStyle>,
  field: string
): CSSProperties {
  const legacy =
    field === "locTitle" ? "title" : field === "locLead" ? "body" : null;
  const style =
    map[field] ?? (legacy ? map[legacy] : undefined) ?? getSlotStyle(map, field);
  return buildCmsSlotStyle(style, { paddingBg: true });
}

export function pageVisualStyle(page: PageLike): VisualStyle {
  return pickVisualStyle(page);
}

export function settingsHeroCopyStyle(
  settings: Record<string, unknown>
): CSSProperties {
  const visual = pickVisualStyle(settings);
  const percent =
    typeof settings.fontSizePercent === "number" ? settings.fontSizePercent : 100;
  const base = buildVisualStyle(visual);
  if (percent !== 100) base.fontSize = `${percent}%`;
  if (visual.backgroundColor) {
    base.padding = "1rem 1.15rem";
    base.borderRadius = "0.65rem";
  }
  return base;
}

export function settingsSlotInlineStyle(
  settings: Record<string, unknown>,
  slotId: string
): CSSProperties {
  const map = pickSlotStyles(settings);
  return buildCmsSlotStyle(getSlotStyle(map, slotId), { paddingBg: true });
}