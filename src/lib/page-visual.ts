import { ABOUT_IMAGE_LOCAL } from "@/lib/site-content";
import { getManagePreviewImage } from "@/lib/sitemap";
import { buildVisualStyle, pickVisualStyle, type VisualStyle } from "@/lib/visual-style";
import type { CSSProperties } from "react";

type PageLike = Record<string, unknown> & { key?: string };

export function resolvePageImageUrl(
  page: PageLike,
  key: string
): string {
  const visual = pickVisualStyle(page);
  if (visual.imageUrl) return visual.imageUrl;
  if (key === "about") return ABOUT_IMAGE_LOCAL;
  return getManagePreviewImage(key);
}

export function pageTextBlockStyle(page: PageLike): CSSProperties {
  const visual = pickVisualStyle(page);
  const base = buildVisualStyle(visual);
  if (visual.backgroundColor) {
    base.padding = "1rem 1.15rem";
    base.borderRadius = "0.65rem";
  }
  return base;
}

export function pageVisualStyle(page: PageLike): VisualStyle {
  return pickVisualStyle(page);
}

export function settingsHeroCopyStyle(
  settings: Record<string, unknown>
): CSSProperties {
  const visual = pickVisualStyle(settings);
  const base = buildVisualStyle(visual);
  if (visual.backgroundColor) {
    base.padding = "1rem 1.15rem";
    base.borderRadius = "0.65rem";
  }
  return base;
}