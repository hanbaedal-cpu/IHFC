/**
 * 시스템관리 설명서 PDF 생성 (한국어 Noto Sans KR)
 * 사용: npx tsx scripts/generate-system-manuals.ts
 */
import { mkdirSync, writeFileSync, existsSync, readFileSync } from "fs";
import { join } from "path";
import { jsPDF } from "jspdf";
import { SYSTEM_MANUAL_DOCS } from "../src/lib/system-manuals";

const ROOT = join(__dirname, "..");
const FONT_DIR = join(ROOT, "assets", "fonts");
const FONT_PATH = join(FONT_DIR, "NotoSansKR-Regular.ttf");
const OUT_DIR = join(ROOT, "public", "manual", "pdf");

const FONT_URL =
  "https://github.com/googlefonts/noto-cjk/raw/main/Sans/OTF/Korean/NotoSansKR-Regular.otf";

async function ensureFont(): Promise<string> {
  mkdirSync(FONT_DIR, { recursive: true });
  if (existsSync(FONT_PATH)) return FONT_PATH;

  // OTF 경로가 실패하면 google fonts github의 TTF 시도
  const candidates = [
    FONT_URL,
    "https://raw.githubusercontent.com/google/fonts/main/ofl/notosanskr/NotoSansKR%5Bwght%5D.ttf",
  ];

  for (const url of candidates) {
    try {
      console.log("Downloading font:", url);
      const res = await fetch(url);
      if (!res.ok) continue;
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 10_000) continue;
      const dest = url.endsWith(".otf")
        ? join(FONT_DIR, "NotoSansKR-Regular.otf")
        : FONT_PATH;
      writeFileSync(dest, buf);
      return dest;
    } catch (e) {
      console.warn("font download failed", e);
    }
  }
  throw new Error("한국어 폰트를 내려받지 못했습니다.");
}

function wrapLines(doc: jsPDF, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const trial = line ? `${line} ${w}` : w;
    if (doc.getTextWidth(trial) > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = trial;
    }
  }
  if (line) lines.push(line);
  // 한글은 공백이 적어 한 덩어리일 수 있음 → 글자 단위 재분할
  const out: string[] = [];
  for (const ln of lines) {
    if (doc.getTextWidth(ln) <= maxWidth) {
      out.push(ln);
      continue;
    }
    let chunk = "";
    for (const ch of ln) {
      const t = chunk + ch;
      if (doc.getTextWidth(t) > maxWidth && chunk) {
        out.push(chunk);
        chunk = ch;
      } else {
        chunk = t;
      }
    }
    if (chunk) out.push(chunk);
  }
  return out;
}

async function main() {
  const fontPath = await ensureFont();
  const fontBin = readFileSync(fontPath);
  const fontB64 = fontBin.toString("base64");
  const fontFile = fontPath.endsWith(".otf")
    ? "NotoSansKR-Regular.otf"
    : "NotoSansKR-Regular.ttf";

  mkdirSync(OUT_DIR, { recursive: true });

  for (const manual of SYSTEM_MANUAL_DOCS) {
    const doc = new jsPDF({ unit: "mm", format: "a4" });
    doc.addFileToVFS(fontFile, fontB64);
    doc.addFont(fontFile, "NotoSansKR", "normal");
    doc.setFont("NotoSansKR", "normal");

    const margin = 18;
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const maxW = pageW - margin * 2;
    let y = margin;

    const ensureSpace = (need: number) => {
      if (y + need > pageH - margin) {
        doc.addPage();
        doc.setFont("NotoSansKR", "normal");
        y = margin;
      }
    };

    doc.setFontSize(16);
    ensureSpace(12);
    for (const line of wrapLines(doc, manual.title, maxW)) {
      doc.text(line, margin, y);
      y += 8;
    }

    doc.setFontSize(10);
    y += 2;
    for (const line of wrapLines(doc, manual.lead, maxW)) {
      ensureSpace(6);
      doc.text(line, margin, y);
      y += 5.5;
    }
    y += 4;

    for (const section of manual.sections) {
      ensureSpace(10);
      doc.setFontSize(12);
      for (const line of wrapLines(doc, section.heading, maxW)) {
        ensureSpace(7);
        doc.text(line, margin, y);
        y += 6.5;
      }
      doc.setFontSize(10);

      for (const p of section.paragraphs || []) {
        for (const line of wrapLines(doc, p, maxW)) {
          ensureSpace(6);
          doc.text(line, margin, y);
          y += 5.2;
        }
        y += 2;
      }

      for (const b of section.bullets || []) {
        const bullet = `• ${b}`;
        for (const line of wrapLines(doc, bullet, maxW - 2)) {
          ensureSpace(6);
          doc.text(line, margin + 2, y);
          y += 5.2;
        }
        y += 1;
      }
      y += 3;
    }

    const out = join(OUT_DIR, manual.pdfFile);
    writeFileSync(out, Buffer.from(doc.output("arraybuffer")));
    console.log("wrote", out);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
