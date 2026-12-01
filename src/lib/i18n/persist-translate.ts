import { shieldProperNouns, unshieldProperNouns } from "./protected-terms";
import type { LocaleTranslations, TargetLocale } from "./locale-fields";

async function fetchMyMemory(text: string, locale: TargetLocale) {
  const langpair = locale === "en" ? "ko|en" : "ko|zh-CN";
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${langpair}`;
  const res = await fetch(url);
  if (!res.ok) return text;
  const data = await res.json();
  return (data?.responseData?.translatedText as string) || text;
}

async function fetchDeepL(text: string, locale: TargetLocale) {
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

async function translateLine(text: string, locale: TargetLocale): Promise<string> {
  const source = (text || "").trim();
  if (!source) return "";
  const { shielded, terms } = shieldProperNouns(source);
  const deepl = await fetchDeepL(shielded, locale);
  const raw = deepl ?? (await fetchMyMemory(shielded, locale));
  return unshieldProperNouns(raw, terms);
}

/** 저장 시점 전용: 한글 필드 맵 → translations.en / translations.zh */
export async function translateFieldMap(
  fields: Record<string, string>
): Promise<LocaleTranslations> {
  const en: Record<string, string> = {};
  const zh: Record<string, string> = {};

  for (const [key, value] of Object.entries(fields)) {
    const source = (value || "").trim();
    if (!source) continue;
    en[key] = await translateLine(source, "en");
    await new Promise((r) => setTimeout(r, 80));
    zh[key] = await translateLine(source, "zh");
    await new Promise((r) => setTimeout(r, 80));
  }

  return { en, zh };
}

export async function translateStringList(
  items: string[],
  locale: TargetLocale
): Promise<string[]> {
  const out: string[] = [];
  for (const item of items) {
    out.push(await translateLine(item, locale));
    await new Promise((r) => setTimeout(r, 60));
  }
  return out;
}