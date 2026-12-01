import { connectDB } from "@/lib/mongodb";
import { FACILITIES, GUIDE_STEPS } from "@/lib/site-content";
import { getSiteSettings } from "@/models/SiteSettings";
import { getPageContent } from "@/models/PageContent";
import { warmTexts } from "./translate";

const PAGE_KEYS = ["about", "facilities", "guide", "status", "location"] as const;

/** 주소·전화는 번역하지 않음 */
export const SETTINGS_TRANSLATABLE_KEYS = [
  "siteName",
  "notice",
  "heroEyebrow",
  "heroTitle",
  "heroSubtitle",
  "aboutTitle",
  "aboutBody",
] as const;

export function collectSettingsStrings(settings: Record<string, unknown>) {
  return SETTINGS_TRANSLATABLE_KEYS.map((key) => String(settings[key] || "")).filter(
    Boolean
  );
}

export function collectPageStrings(page: {
  title?: string;
  subtitle?: string;
  body?: string;
}) {
  return [page.title, page.subtitle, page.body].filter(
    (v): v is string => typeof v === "string" && v.trim().length > 0
  );
}

export function collectStaticStrings() {
  const out: string[] = [];
  for (const item of FACILITIES) {
    out.push(item.name, item.size, item.desc);
  }
  for (const step of GUIDE_STEPS) {
    out.push(step.meta, step.title, ...step.items);
  }
  return out;
}

export async function warmSettingsStrings(settings: Record<string, unknown>) {
  await warmTexts(collectSettingsStrings(settings));
}

export async function warmPageStrings(page: {
  title?: string;
  subtitle?: string;
  body?: string;
}) {
  await warmTexts(collectPageStrings(page));
}

export async function warmStaticSiteContent() {
  await warmTexts(collectStaticStrings());
}

export async function ensureTranslationCache() {
  await connectDB();
  await warmStaticSiteContent();
  const settings = await getSiteSettings();
  const settingsPlain =
    typeof settings.toObject === "function"
      ? (settings.toObject() as Record<string, unknown>)
      : (settings as unknown as Record<string, unknown>);
  await warmSettingsStrings(settingsPlain);
  for (const key of PAGE_KEYS) {
    const page = await getPageContent(key);
    const plain =
      typeof page.toObject === "function"
        ? (page.toObject() as { title?: string; subtitle?: string; body?: string })
        : (page as { title?: string; subtitle?: string; body?: string });
    await warmPageStrings(plain);
  }
}