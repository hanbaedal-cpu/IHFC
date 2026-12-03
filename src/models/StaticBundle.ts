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
    /** CMS에서 직접 편집한 경우 true — 코드 상수로 덮어쓰지 않음 */
    customized: { type: Boolean, default: false },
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
    // 원문이 비어 있는 필드는 번역이 없어도 정상
    return (
      (!!step.title?.trim() && !tr?.title?.trim()) ||
      (!!step.meta?.trim() && !tr?.meta?.trim()) ||
      (step.items?.length ?? 0) > (tr?.items?.length ?? 0)
    );
  });
}

function facilitiesNeedDbTranslation(
  items: FacilityBundleItem[] | undefined,
  locale: "en" | "zh"
): boolean {
  if (!items?.length) return true;
  return items.some((row) => {
    const tr = row.translations?.[locale];
    // 원문이 비어 있는 필드는 번역이 없어도 정상
    return (
      (!!row.name?.trim() && !tr?.name?.trim()) ||
      (!!row.size?.trim() && !tr?.size?.trim()) ||
      (!!row.desc?.trim() && !tr?.desc?.trim())
    );
  });
}

export type FacilitySource = {
  name: string;
  size: string;
  desc: string;
  image: string;
};

async function buildFacilitiesBundle(
  source: FacilitySource[] = FACILITIES as unknown as FacilitySource[],
  previous: FacilityBundleItem[] = []
): Promise<FacilityBundleItem[]> {
  const items: FacilityBundleItem[] = [];
  for (const row of source) {
    const base = {
      name: row.name,
      size: row.size,
      desc: row.desc,
      image: row.image,
    };
    // 텍스트가 바뀌지 않은 카드는 기존 번역을 재사용 (번역 호출 절약)
    const prev = previous.find(
      (p) =>
        p.name === base.name &&
        p.size === base.size &&
        p.desc === base.desc &&
        !facilitiesNeedDbTranslation([p], "en") &&
        !facilitiesNeedDbTranslation([p], "zh")
    );
    const translations =
      prev?.translations ??
      (await translateFieldMap({
        name: base.name,
        size: base.size,
        desc: base.desc,
      }));
    items.push({ ...base, translations });
  }
  return items;
}

/** CMS에서 시설 카드를 저장 (번역 포함, 이후 코드 상수로 덮어쓰지 않음) */
export async function saveFacilities(source: FacilitySource[]) {
  await connectDB();
  const doc = await StaticBundle.findOne({ key: "facilities" });
  const previous = (doc?.items as FacilityBundleItem[]) || [];
  const items = await buildFacilitiesBundle(source, previous);
  await StaticBundle.findOneAndUpdate(
    { key: "facilities" },
    { sourceHash: facilitiesSourceHash(), items, customized: true },
    { upsert: true }
  );
  return items;
}

/** 편집 내용을 버리고 코드 기본값으로 복구 */
export async function resetFacilities() {
  await connectDB();
  await StaticBundle.deleteOne({ key: "facilities" });
}

export type GuideSource = { meta: string; title: string; items: string[] };

async function buildGuideBundle(
  source: GuideSource[] = GUIDE_STEPS as unknown as GuideSource[],
  previous: GuideBundleItem[] = []
): Promise<GuideBundleItem[]> {
  const items: GuideBundleItem[] = [];
  for (const row of source) {
    const prev = previous.find(
      (p) =>
        p.meta === row.meta &&
        p.title === row.title &&
        JSON.stringify(p.items) === JSON.stringify(row.items) &&
        !guideStepsNeedDbTranslation([p], "en") &&
        !guideStepsNeedDbTranslation([p], "zh")
    );
    if (prev) {
      items.push({
        meta: row.meta,
        title: row.title,
        items: row.items,
        translations: prev.translations,
      });
      continue;
    }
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

/** CMS에서 이용안내 단계를 저장 (번역 포함, 이후 코드 상수로 덮어쓰지 않음) */
export async function saveGuideSteps(source: GuideSource[]) {
  await connectDB();
  const doc = await StaticBundle.findOne({ key: "guide_steps" });
  const previous = (doc?.items as GuideBundleItem[]) || [];
  const items = await buildGuideBundle(source, previous);
  await StaticBundle.findOneAndUpdate(
    { key: "guide_steps" },
    { sourceHash: guideSourceHash(), items, customized: true },
    { upsert: true }
  );
  return items;
}

/** 편집 내용을 버리고 코드 기본값으로 복구 */
export async function resetGuideSteps() {
  await connectDB();
  await StaticBundle.deleteOne({ key: "guide_steps" });
}

/** 코드 상수 기준 시설·이용안내 번역을 DB에 저장 */
export async function ensureStaticBundles(force = false) {
  await connectDB();
  const facHash = facilitiesSourceHash();
  const guideHash = guideSourceHash();

  const facDoc = await StaticBundle.findOne({ key: "facilities" });
  const facItems = facDoc?.items as FacilityBundleItem[] | undefined;
  const facCustom = facDoc?.customized === true && !!facItems?.length;
  const facStale =
    force ||
    !facDoc ||
    (!facCustom && facDoc.sourceHash !== facHash) ||
    facilitiesNeedDbTranslation(facItems, "en") ||
    facilitiesNeedDbTranslation(facItems, "zh");
  if (facStale) {
    // 편집본은 저장된 항목 기준으로 번역만 보충하고, 코드 상수로 덮어쓰지 않음
    const items = facCustom
      ? await buildFacilitiesBundle(facItems!, facItems!)
      : await buildFacilitiesBundle();
    await StaticBundle.findOneAndUpdate(
      { key: "facilities" },
      { sourceHash: facHash, items, customized: facCustom },
      { upsert: true }
    );
  }

  const guideDoc = await StaticBundle.findOne({ key: "guide_steps" });
  const guideItems = guideDoc?.items as GuideBundleItem[] | undefined;
  const guideCustom = guideDoc?.customized === true && !!guideItems?.length;
  const guideStale =
    force ||
    !guideDoc ||
    (!guideCustom && guideDoc.sourceHash !== guideHash) ||
    guideStepsNeedDbTranslation(guideItems, "en") ||
    guideStepsNeedDbTranslation(guideItems, "zh");
  if (guideStale) {
    // 편집본은 저장된 항목 기준으로 번역만 보충하고, 코드 상수로 덮어쓰지 않음
    const items = guideCustom
      ? await buildGuideBundle(guideItems!, guideItems!)
      : await buildGuideBundle();
    await StaticBundle.findOneAndUpdate(
      { key: "guide_steps" },
      { sourceHash: guideHash, items, customized: guideCustom },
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

  {
    await connectDB();
    const customDoc = await StaticBundle.findOne({ key: "facilities" });
    const customItems = customDoc?.items as FacilityBundleItem[] | undefined;
    // CMS에서 편집된 경우: 코드 카탈로그 대신 저장된 번역을 사용
    if (customDoc?.customized === true && customItems?.length) {
      if (facilitiesNeedDbTranslation(customItems, locale as "en" | "zh")) {
        void ensureStaticBundles().catch((err) =>
          console.error("ensureStaticBundles facilities", err)
        );
      }
      return mapFacilitiesFromBundle(customItems, locale as "en" | "zh");
    }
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

  {
    await connectDB();
    const customDoc = await StaticBundle.findOne({ key: "guide_steps" });
    const customItems = customDoc?.items as GuideBundleItem[] | undefined;
    // CMS에서 편집된 경우: 코드 카탈로그 대신 저장된 번역을 사용
    if (customDoc?.customized === true && customItems?.length) {
      if (guideStepsNeedDbTranslation(customItems, locale as "en" | "zh")) {
        void ensureStaticBundles().catch((err) =>
          console.error("ensureStaticBundles guide", err)
        );
      }
      return mapGuideFromBundle(customItems, locale as "en" | "zh");
    }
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