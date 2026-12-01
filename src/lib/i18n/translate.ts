import { createHash } from "crypto";
import { connectDB } from "@/lib/mongodb";
import { TranslationCache } from "@/models/TranslationCache";
import type { Locale } from "./types";
import { shieldProperNouns, unshieldProperNouns } from "./protected-terms";

function hashSource(source: string) {
  return createHash("sha1").update(source).digest("hex");
}

async function fetchMyMemory(text: string, locale: "en" | "zh") {
  const langpair = locale === "en" ? "ko|en" : "ko|zh-CN";
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${langpair}`;
  const res = await fetch(url);
  if (!res.ok) return text;
  const data = await res.json();
  return (data?.responseData?.translatedText as string) || text;
}

async function fetchDeepL(text: string, locale: "en" | "zh") {
  const key = process.env.DEEPL_API_KEY;
  if (!key) return null;
  const target = locale === "en" ? "EN" : "ZH";
  const res = await fetch("https://api-free.deepl.com/v2/translate", {
    method: "POST",
    headers: {
      Authorization: `DeepL-Auth-Key ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ text: [text], source_lang: "KO", target_lang: target }),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { translations?: { text: string }[] };
  return data.translations?.[0]?.text ?? null;
}

/** 저장 시점 전용 — 외부 번역 API 호출 */
async function fetchLiveTranslation(text: string, locale: "en" | "zh") {
  const deepl = await fetchDeepL(text, locale);
  if (deepl) return deepl;
  return fetchMyMemory(text, locale);
}

async function upsertCache(source: string, locale: "en" | "zh", translated: string) {
  await connectDB();
  const sourceHash = hashSource(source);
  await TranslationCache.findOneAndUpdate(
    { sourceHash, locale },
    { source, translated },
    { upsert: true, new: true }
  );
}

/** 공개 경로: 캐시만 조회 (미스 시 한글 원문) */
export async function getCachedTranslation(
  text: string,
  locale: Locale
): Promise<string | null> {
  if (locale === "ko") return text;
  const source = (text || "").trim();
  if (!source) return "";
  try {
    await connectDB();
    const cached = await TranslationCache.findOne({
      sourceHash: hashSource(source),
      locale,
    });
    return cached?.translated ?? null;
  } catch (error) {
    console.error("getCachedTranslation failed", error);
    return null;
  }
}

export async function translateText(text: string, locale: Locale) {
  const source = (text || "").trim();
  if (!source || locale === "ko") return source;

  const cached = await getCachedTranslation(source, locale);
  if (cached) return cached;

  try {
    const { shielded, terms } = shieldProperNouns(source);
    const raw = await fetchLiveTranslation(shielded, locale);
    const translated = unshieldProperNouns(raw, terms);
    if (translated && translated !== source) {
      await upsertCache(source, locale as "en" | "zh", translated);
      return translated;
    }
  } catch (error) {
    console.error("translateText live fallback failed", error);
  }
  return source;
}

/** CMS 저장·시드용: en/zh 캐시 선채움 */
export async function warmText(text: string, locale: "en" | "zh") {
  const source = (text || "").trim();
  if (!source) return;

  try {
    await connectDB();
    const sourceHash = hashSource(source);
    const existing = await TranslationCache.findOne({ sourceHash, locale });
    if (existing?.translated) return;

    const { shielded, terms } = shieldProperNouns(source);
    const raw = await fetchLiveTranslation(shielded, locale);
    const translated = unshieldProperNouns(raw, terms);
    await upsertCache(source, locale, translated);
    await new Promise((r) => setTimeout(r, 120));
  } catch (error) {
    console.error("warmText failed", locale, error);
  }
}

export async function warmTexts(strings: string[]) {
  const unique = [...new Set(strings.map((s) => s.trim()).filter(Boolean))];
  for (const value of unique) {
    await warmText(value, "en");
    await warmText(value, "zh");
  }
}

export async function translateMany(values: string[], locale: Locale) {
  return Promise.all(values.map((value) => translateText(value, locale)));
}