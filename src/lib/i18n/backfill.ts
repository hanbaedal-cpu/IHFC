import { connectDB } from "@/lib/mongodb";
import { getSiteSettings, SiteSettings } from "@/models/SiteSettings";
import { getPageContent, PageContent } from "@/models/PageContent";
import {
  PAGE_TRANSLATABLE_KEYS,
  SETTINGS_TRANSLATABLE_KEYS,
} from "./locale-fields";
import { translateFieldMap } from "./persist-translate";
import { ensureStaticBundles } from "@/models/StaticBundle";

const PAGE_KEYS = ["about", "facilities", "guide", "status", "location"] as const;

function settingsFieldMap(doc: Record<string, unknown>) {
  const fields: Record<string, string> = {};
  for (const key of SETTINGS_TRANSLATABLE_KEYS) {
    fields[key] = String(doc[key] ?? "");
  }
  return fields;
}

function pageFieldMap(doc: { title?: string; subtitle?: string; body?: string }) {
  const fields: Record<string, string> = {};
  for (const key of PAGE_TRANSLATABLE_KEYS) {
    fields[key] = String(doc[key] ?? "");
  }
  return fields;
}

function needsTranslation(
  fields: Record<string, string>,
  existing?: { en?: Record<string, string>; zh?: Record<string, string> }
) {
  for (const [key, value] of Object.entries(fields)) {
    if (!value.trim()) continue;
    if (!existing?.en?.[key]?.trim() || !existing?.zh?.[key]?.trim()) return true;
  }
  return false;
}

export async function backfillSettingsTranslations(force = false) {
  await connectDB();
  const settings = await getSiteSettings();
  const plain =
    typeof settings.toObject === "function"
      ? (settings.toObject() as Record<string, unknown>)
      : (settings as unknown as Record<string, unknown>);
  const fields = settingsFieldMap(plain);
  const existing = plain.translations as
    | { en?: Record<string, string>; zh?: Record<string, string> }
    | undefined;
  if (!force && !needsTranslation(fields, existing)) return;
  const translations = await translateFieldMap(fields);
  await SiteSettings.updateOne({ key: "main" }, { $set: { translations } });
}

export async function backfillPageTranslations(force = false) {
  await connectDB();
  for (const key of PAGE_KEYS) {
    const page = await getPageContent(key);
    const plain =
      typeof page.toObject === "function"
        ? (page.toObject() as { title?: string; subtitle?: string; body?: string })
        : (page as { title?: string; subtitle?: string; body?: string });
    const fields = pageFieldMap(plain);
    const existing = (page as { translations?: { en?: Record<string, string> } })
      .translations;
    if (!force && !needsTranslation(fields, existing)) continue;
    const translations = await translateFieldMap(fields);
    await PageContent.updateOne({ key }, { $set: { translations } });
  }
}

export async function regenerateAllTranslations(force = false) {
  await backfillSettingsTranslations(force);
  await backfillPageTranslations(force);
  await ensureStaticBundles(force);
}