import { createHash } from "crypto";
import { Schema, models, model } from "mongoose";
import { FACILITIES, GUIDE_STEPS } from "@/lib/site-content";
import { connectDB } from "@/lib/mongodb";
import { translateFieldMap, translateStringList } from "@/lib/i18n/persist-translate";
import type { LocaleTranslations } from "@/lib/i18n/locale-fields";

export type FacilityBundleItem = {
  name: string;
  size: string;
  desc: string;
  image: string;
  translations: LocaleTranslations;
};

export type GuideBundleItem = {
  meta: string;
  title: string;
  items: string[];
  translations: LocaleTranslations & {
    en?: Record<string, string> & { items?: string[] };
    zh?: Record<string, string> & { items?: string[] };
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
        en: { ...base.en, items: enItems },
        zh: { ...base.zh, items: zhItems },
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
  if (force || !facDoc || facDoc.sourceHash !== facHash) {
    const items = await buildFacilitiesBundle();
    await StaticBundle.findOneAndUpdate(
      { key: "facilities" },
      { sourceHash: facHash, items },
      { upsert: true }
    );
  }

  const guideDoc = await StaticBundle.findOne({ key: "guide_steps" });
  if (force || !guideDoc || guideDoc.sourceHash !== guideHash) {
    const items = await buildGuideBundle();
    await StaticBundle.findOneAndUpdate(
      { key: "guide_steps" },
      { sourceHash: guideHash, items },
      { upsert: true }
    );
  }
}

export async function getFacilitiesForLocale(locale: "ko" | "en" | "zh") {
  await connectDB();
  let doc = await StaticBundle.findOne({ key: "facilities" });
  if (!doc) {
    await ensureStaticBundles();
    doc = await StaticBundle.findOne({ key: "facilities" });
  }
  const items = (doc?.items as FacilityBundleItem[]) || FACILITIES;
  if (locale === "ko") {
    return items.map(({ name, size, desc, image }) => ({ name, size, desc, image }));
  }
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

export async function getGuideStepsForLocale(locale: "ko" | "en" | "zh") {
  await connectDB();
  let doc = await StaticBundle.findOne({ key: "guide_steps" });
  if (!doc) {
    await ensureStaticBundles();
    doc = await StaticBundle.findOne({ key: "guide_steps" });
  }
  const items = (doc?.items as GuideBundleItem[]) || GUIDE_STEPS;
  if (locale === "ko") {
    return items.map(({ meta, title, items: list }) => ({ meta, title, items: list }));
  }
  return items.map((step) => {
    const tr = step.translations?.[locale];
    const enZhItems = tr && "items" in tr ? (tr.items as string[] | undefined) : undefined;
    return {
      meta: tr?.meta || step.meta,
      title: tr?.title || step.title,
      items: enZhItems?.length ? enZhItems : step.items,
    };
  });
}