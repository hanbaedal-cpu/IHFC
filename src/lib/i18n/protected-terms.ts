/** 번역 시 깨지기 쉬운 고유명사 — 플레이스홀더로 보호 후 복원 */
const PROTECTED_TERMS = [
  "근로복지공단 인천병원 장례식장",
  "근로복지공단 인천병원",
  "KCOMWEL Incheon Hospital",
] as const;

const MARK = "\uE000";

export function shieldProperNouns(text: string): { shielded: string; terms: string[] } {
  let shielded = text;
  const terms: string[] = [];
  const sorted = [...PROTECTED_TERMS].sort((a, b) => b.length - a.length);

  for (const term of sorted) {
    if (!shielded.includes(term)) continue;
    const idx = terms.length;
    terms.push(term);
    shielded = shielded.split(term).join(`${MARK}${idx}${MARK}`);
  }
  return { shielded, terms };
}

export function unshieldProperNouns(text: string, terms: string[]): string {
  let out = text;
  terms.forEach((term, idx) => {
    const ph = `${MARK}${idx}${MARK}`;
    out = out.split(ph).join(term);
  });
  return out;
}