import { createHash } from "crypto";
import { Schema, models, model } from "mongoose";
import { FACILITIES, GUIDE_STEPS } from "@/lib/site-content";
import { connectDB } from "@/lib/mongodb";
import { translateFieldMap, translateStringList } from "@/lib/i18n/persist-translate";
import type { LocaleTranslations } from "@/lib/i18n/locale-fields";
import { facilitiesFromCatalog } from "@/lib/i18n/facilities-locales";
import { guideStepsFromCatalog } from "@/lib/i18n/guide-steps-locales";
import type { Locale } from "@/lib/i18n/types";

export type FacilityBundleItem = {
  name: string;
  size: string;
  desc: string;
  image: string;
  translations: LocaleTranslations;
};

export type GuideLocaleBlock = {
  meta?: string;
  title?: string;
  items?: string[];
};

export type GuideBundleItem = {
  meta: string;
  title: string;
  items: string[];
  translations: {
    en?: GuideLocaleBlock;
    zh?: GuideLocaleBlock;
  };
};

const StaticBundleSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, enum: ["facilities", "guide_steps"] },
    sourceHash: { type: String, required: true },
    items: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: true }
);

export const StaticBundle =
  models.StaticBundle || model("StaticBundle", StaticBundleSchema);

function facilitiesSourceHash() {
  return createHash("sha1").update(JSON.stringify(FACILITIES)).digest("hex");
}

function guideSourceHash() {
  return createHash("sha1").update(JSON.stringify(GUIDE_STEPS)).digest("hex");
}

function guideStepsNeedDbTranslation(
  items: GuideBundleItem[] | undefined,
  locale: "en" | "zh"
): boolean {
  if (!items?.length) return true;
  return items.some((step) => {
    const tr = step.translations?.[locale];
    return !tr?.title?.trim() || !tr?.meta?.trim() || !tr?.items?.length;
  });
}

function facilitiesNeedDbTranslation(
  items: FacilityBundleItem[] | undefined,
  locale: "en" | "zh"
): boolean {
  if (!items?.length) return true;
  return items.some((row) => {
    const tr = row.translations?.[locale];
    return !tr?.name?.trim() || !tr?.size?.trim() || !tr?.desc?.trim();
  });
}

async function buildFacilitiesBundle(): Promise<FacilityBundleItem[]> {
  const items: FacilityBundleItem[] = [];
  for (const row of FACILITIES) {
    const translations = await translateFieldMap({
      name: row.name,
      size: row.size,
      desc: row.desc,
    });
    items.push({ ...row, translations });
  }
  return items;
}

async function buildGuideBundle(): Promise<GuideBundleItem[]> {
  const items: GuideBundleItem[] = [];
  for (const row of GUIDE_STEPS) {
    const base = await translateFieldMap({ meta: row.meta, title: row.title });
    const enItems = await translateStringList(row.items, "en");
    const zhItems = await translateStringList(row.items, "zh");
    items.push({
      meta: row.meta,
      title: row.title,
      items: row.items,
      translations: {
        en: { meta: base.en?.meta, title: base.en?.title, items: enItems },
        zh: { meta: base.zh?.meta, title: base.zh?.title, items: zhItems },
      },
    });
  }
  return items;
}

/** 코드 상수 기준 시설·이용안내 번역을 DB에 저장 */
export async function ensureStaticBundles(force = false) {
  await connectDB();
  const facHash = facilitiesSourceHash();
  const guideHash = guideSourceHash();

  const facDoc = await StaticBundle.findOne({ key: "facilities" });
  const facItems = facDoc?.items as FacilityBundleItem[] | undefined;
  const facStale =
    force ||
    !facDoc ||
    facDoc.sourceHash !== facHash ||
    facilitiesNeedDbTranslation(facItems, "en") ||
    facilitiesNeedDbTranslation(facItems, "zh");
  if (facStale) {
    const items = await buildFacilitiesBundle();
    await StaticBundle.findOneAndUpdate(
      { key: "facilities" },
      { sourceHash: facHash, items },
      { upsert: true }
    );
  }

  const guideDoc = await StaticBundle.findOne({ key: "guide_steps" });
  const guideItems = guideDoc?.items as GuideBundleItem[] | undefined;
  const guideStale =
    force ||
    !guideDoc ||
    guideDoc.sourceHash !== guideHash ||
    guideStepsNeedDbTranslation(guideItems, "en") ||
    guideStepsNeedDbTranslation(guideItems, "zh");
  if (guideStale) {
    const items = await buildGuideBundle();
    await StaticBundle.findOneAndUpdate(
      { key: "guide_steps" },
      { sourceHash: guideHash, items },
      { upsert: true }
    );
  }
}

function mapFacilitiesFromBundle(items: FacilityBundleItem[], locale: "en" | "zh") {
  return items.map((item) => {
    const tr = item.translations?.[locale];
    return {
      name: tr?.name || item.name,
      size: tr?.size || item.size,
      desc: tr?.desc || item.desc,
      image: item.image,
    };
  });
}

function facilityTextLooksKorean(text: string) {
  return /[\u3131-\uD79D]/.test(text);
}

function facilitiesFromCatalogWithImages(locale: "en" | "zh") {
  const catalog = facilitiesFromCatalog(locale);
  if (!catalog) return null;
  return catalog.map((row, i) => ({
    ...row,
    image: FACILITIES[i]?.image ?? "",
  }));
}

export async function getFacilitiesForLocale(locale: Locale) {
  if (locale === "ko") {
    await connectDB();
    const doc = await StaticBundle.findOne({ key: "facilities" });
    const items = (doc?.items as FacilityBundleItem[]) || FACILITIES;
    return items.map(({ name, size, desc, image }) => ({ name, size, desc, image }));
  }

  const catalogRows = facilitiesFromCatalogWithImages(locale);
  if (catalogRows) {
    await connectDB();
    const doc = await StaticBundle.findOne({ key: "facilities" });
    const items = doc?.items as FacilityBundleItem[] | undefined;
    if (items?.length && !facilitiesNeedDbTranslation(items, locale)) {
      const mapped = mapFacilitiesFromBundle(items, locale);
      if (!facilityTextLooksKorean(mapped[0]?.name ?? "")) return mapped;
    }
    void ensureStaticBundles().catch((err) =>
      console.error("ensureStaticBundles facilities", err)
    );
    return catalogRows;
  }

  await connectDB();
  let doc = await StaticBundle.findOne({ key: "facilities" });
  if (
    !doc ||
    facilitiesNeedDbTranslation(doc.items as FacilityBundleItem[], locale as "en" | "zh")
  ) {
    await ensureStaticBundles();
    doc = await StaticBundle.findOne({ key: "facilities" });
  }
  const items = (doc?.items as FacilityBundleItem[]) || FACILITIES;
  return mapFacilitiesFromBundle(items, locale as "en" | "zh");
}

function mapGuideFromBundle(items: GuideBundleItem[], locale: "en" | "zh") {
  return items.map((step) => {
    const tr = step.translations?.[locale];
    return {
      meta: tr?.meta || step.meta,
      title: tr?.title || step.title,
      items: tr?.items?.length ? tr.items : step.items,
    };
  });
}

function stepTextLooksKorean(text: string) {
  return /[\u3131-\uD79D]/.test(text);
}

export async function getGuideStepsForLocale(locale: Locale) {
  if (locale === "ko") {
    await connectDB();
    const doc = await StaticBundle.findOne({ key: "guide_steps" });
    const items = (doc?.items as GuideBundleItem[]) || GUIDE_STEPS;
    return items.map(({ meta, title, items: list }) => ({ meta, title, items: list }));
  }

  const catalog = guideStepsFromCatalog(locale);
  if (catalog) {
    await connectDB();
    const doc = await StaticBundle.findOne({ key: "guide_steps" });
    const items = doc?.items as GuideBundleItem[] | undefined;
    if (items?.length && !guideStepsNeedDbTranslation(items, locale)) {
      const mapped = mapGuideFromBundle(items, locale);
      if (!stepTextLooksKorean(mapped[0]?.title ?? "")) return mapped;
    }
    void ensureStaticBundles().catch((err) =>
      console.error("ensureStaticBundles guide", err)
    );
    return catalog;
  }

  await connectDB();
  let doc = await StaticBundle.findOne({ key: "guide_steps" });
  if (!doc || guideStepsNeedDbTranslation(doc.items as GuideBundleItem[], locale as "en" | "zh")) {
    await ensureStaticBundles();
    doc = await StaticBundle.findOne({ key: "guide_steps" });
  }
  const items = (doc?.items as GuideBundleItem[]) || GUIDE_STEPS;
  return mapGuideFromBundle(items, locale as "en" | "zh");
}