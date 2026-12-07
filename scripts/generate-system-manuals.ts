/**
 * 시스템관리 설명서 PDF 생성 — A4 가로(좌측 화면 / 우측 설명)
 * 사용: npx tsx scripts/generate-system-manuals.ts
 */
import { mkdirSync, writeFileSync, existsSync, readFileSync } from "fs";
import { join } from "path";
import { jsPDF } from "jspdf";
import sharp from "sharp";
import {
  SYSTEM_MANUAL_DOCS,
  resolveSectionVisual,
  type SystemManualDoc,
} from "../src/lib/system-manuals";

const ROOT = join(__dirname, "..");
const FONT_DIR = join(ROOT, "assets", "fonts");
const FONT_PATH = join(FONT_DIR, "NotoSansKR-Regular.ttf");
const OUT_DIR = join(ROOT, "public", "manual", "pdf");
const PUBLIC_DIR = join(ROOT, "public");

const FONT_URL =
  "https://github.com/googlefonts/noto-cjk/raw/main/Sans/OTF/Korean/NotoSansKR-Regular.otf";

async function ensureFont(): Promise<string> {
  mkdirSync(FONT_DIR, { recursive: true });
  if (existsSync(FONT_PATH)) return FONT_PATH;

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

function publicPath(href: string) {
  return join(PUBLIC_DIR, ...href.replace(/^\//, "").split("/"));
}

async function loadImageJpeg(href: string): Promise<{
  data: string;
  width: number;
  height: number;
} | null> {
  const abs = publicPath(href);
  if (!existsSync(abs)) {
    console.warn("missing image:", href);
    return null;
  }
  try {
    const pipeline = sharp(abs)
      .rotate()
      .resize({ width: 1400, height: 900, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 80, mozjpeg: true });
    const { data, info } = await pipeline.toBuffer({ resolveWithObject: true });
    return {
      data: data.toString("base64"),
      width: info.width || 1200,
      height: info.height || 800,
    };
  } catch (e) {
    console.warn("image convert failed", href, e);
    return null;
  }
}

function drawRoundedRect(
  doc: jsPDF,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: [number, number, number]
) {
  doc.setFillColor(...fill);
  doc.roundedRect(x, y, w, h, r, r, "F");
}

function fitContain(
  srcW: number,
  srcH: number,
  boxW: number,
  boxH: number
): { w: number; h: number } {
  const ratio = Math.min(boxW / srcW, boxH / srcH);
  return { w: srcW * ratio, h: srcH * ratio };
}

async function drawLeftVisual(
  doc: jsPDF,
  href: string,
  area: { x: number; y: number; w: number; h: number },
  caption: string
) {
  drawRoundedRect(doc, area.x, area.y, area.w, area.h, 3, [236, 242, 239]);
  const img = await loadImageJpeg(href);
  const pad = 4;
  const captionH = 7;
  const boxW = area.w - pad * 2;
  const boxH = area.h - pad * 2 - captionH;
  if (img) {
    const fitted = fitContain(img.width, img.height, boxW, boxH);
    const ix = area.x + pad + (boxW - fitted.w) / 2;
    const iy = area.y + pad + (boxH - fitted.h) / 2;
    doc.addImage(img.data, "JPEG", ix, iy, fitted.w, fitted.h);
  } else {
    doc.setFontSize(11);
    doc.setTextColor(90, 110, 100);
    doc.text("화면 미리보기", area.x + area.w / 2, area.y + area.h / 2, {
      align: "center",
    });
  }
  doc.setFontSize(8);
  doc.setTextColor(70, 90, 80);
  const capLines = wrapLines(doc, caption, area.w - 8);
  doc.text(capLines[0] || caption, area.x + area.w / 2, area.y + area.h - 3.2, {
    align: "center",
  });
  doc.setTextColor(30, 40, 36);
}

function drawPageChrome(
  doc: jsPDF,
  manual: SystemManualDoc,
  pageLabel: string,
  pageW: number,
  pageH: number
) {
  doc.setFillColor(31, 74, 60);
  doc.rect(0, 0, pageW, 8, "F");
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text(manual.title, 10, 5.4);
  doc.text(pageLabel, pageW - 10, 5.4, { align: "right" });
  doc.setTextColor(30, 40, 36);

  doc.setDrawColor(210, 220, 214);
  doc.setLineWidth(0.2);
  doc.line(10, pageH - 7, pageW - 10, pageH - 7);
  doc.setFontSize(7.5);
  doc.setTextColor(110, 125, 118);
  doc.text("IHFC 시스템관리 · A4 가로", 10, pageH - 3.5);
  doc.setTextColor(30, 40, 36);
}

async function renderCover(
  doc: jsPDF,
  manual: SystemManualDoc,
  fontReady: () => void
) {
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  fontReady();
  drawPageChrome(doc, manual, "표지", pageW, pageH);

  const margin = 12;
  const top = 14;
  const bottom = 12;
  const gap = 8;
  const contentH = pageH - top - bottom;
  const leftW = pageW * 0.52;
  const rightX = margin + leftW + gap;
  const rightW = pageW - rightX - margin;

  await drawLeftVisual(
    doc,
    manual.imageSrc,
    { x: margin, y: top, w: leftW, h: contentH },
    "대표 화면"
  );

  let y = top + 8;
  doc.setFontSize(9);
  doc.setTextColor(70, 110, 95);
  doc.text(
    manual.category === "tech" ? "테크니컬 문서" : "사용설명서",
    rightX,
    y
  );
  y += 10;

  doc.setTextColor(20, 40, 34);
  doc.setFontSize(18);
  for (const line of wrapLines(doc, manual.title, rightW)) {
    doc.text(line, rightX, y);
    y += 9;
  }
  y += 4;

  doc.setFontSize(10.5);
  doc.setTextColor(45, 60, 52);
  for (const line of wrapLines(doc, manual.lead, rightW)) {
    if (y > pageH - bottom - 10) break;
    doc.text(line, rightX, y);
    y += 5.8;
  }

  y = pageH - bottom - 14;
  doc.setFontSize(8.5);
  doc.setTextColor(90, 110, 100);
  doc.text("좌측: 실제 화면 · 우측: 설명", rightX, y);
  doc.text("용지: A4 가로(landscape)", rightX, y + 5);
}

async function renderSectionPage(
  doc: jsPDF,
  manual: SystemManualDoc,
  sectionIndex: number,
  fontReady: () => void,
  isContinuation = false,
  startParagraph = 0,
  startBullet = 0
): Promise<{ nextParagraph: number; nextBullet: number; done: boolean }> {
  const section = manual.sections[sectionIndex];
  const visual = resolveSectionVisual(manual, section, sectionIndex);
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  fontReady();
  drawPageChrome(
    doc,
    manual,
    `${sectionIndex + 1}/${manual.sections.length}${isContinuation ? " (계속)" : ""}`,
    pageW,
    pageH
  );

  const margin = 12;
  const top = 14;
  const bottom = 12;
  const gap = 8;
  const contentH = pageH - top - bottom;
  const leftW = pageW * 0.48;
  const rightX = margin + leftW + gap;
  const rightW = pageW - rightX - margin;

  await drawLeftVisual(
    doc,
    visual.imageSrc,
    { x: margin, y: top, w: leftW, h: contentH },
    visual.imageCaption
  );

  let y = top + 4;
  doc.setFontSize(13);
  doc.setTextColor(24, 55, 45);
  for (const line of wrapLines(
    doc,
    isContinuation ? `${section.heading} (계속)` : section.heading,
    rightW
  )) {
    doc.text(line, rightX, y);
    y += 6.5;
  }
  y += 2;

  const paragraphs = section.paragraphs || [];
  const bullets = section.bullets || [];
  let pIdx = startParagraph;
  let bIdx = startBullet;

  doc.setFontSize(9.5);
  doc.setTextColor(35, 48, 42);

  while (pIdx < paragraphs.length) {
    const lines = wrapLines(doc, paragraphs[pIdx], rightW);
    const need = lines.length * 5.1 + 2.2;
    if (y + need > pageH - bottom && (pIdx > startParagraph || bIdx > startBullet || lines.length > 3)) {
      return { nextParagraph: pIdx, nextBullet: 0, done: false };
    }
    for (const line of lines) {
      if (y > pageH - bottom) {
        return { nextParagraph: pIdx, nextBullet: 0, done: false };
      }
      doc.text(line, rightX, y);
      y += 5.1;
    }
    y += 2.2;
    pIdx += 1;
  }

  while (bIdx < bullets.length) {
    const bulletLines = wrapLines(doc, `• ${bullets[bIdx]}`, rightW - 1);
    const need = bulletLines.length * 5 + 1.2;
    if (y + need > pageH - bottom && (pIdx > 0 || bIdx > startBullet)) {
      return { nextParagraph: paragraphs.length, nextBullet: bIdx, done: false };
    }
    for (const line of bulletLines) {
      if (y > pageH - bottom) {
        return { nextParagraph: paragraphs.length, nextBullet: bIdx, done: false };
      }
      doc.text(line, rightX, y);
      y += 5;
    }
    y += 1.2;
    bIdx += 1;
  }

  return { nextParagraph: paragraphs.length, nextBullet: bullets.length, done: true };
}

async function buildManualPdf(
  manual: SystemManualDoc,
  fontFile: string,
  fontB64: string
) {
  const doc = new jsPDF({
    unit: "mm",
    format: "a4",
    orientation: "landscape",
  });
  const fontReady = () => {
    doc.addFileToVFS(fontFile, fontB64);
    doc.addFont(fontFile, "NotoSansKR", "normal");
    doc.setFont("NotoSansKR", "normal");
  };
  fontReady();

  await renderCover(doc, manual, fontReady);

  for (let i = 0; i < manual.sections.length; i++) {
    doc.addPage("a4", "landscape");
    fontReady();
    let p = 0;
    let b = 0;
    let cont = false;
    for (;;) {
      const result = await renderSectionPage(doc, manual, i, fontReady, cont, p, b);
      if (result.done) break;
      p = result.nextParagraph;
      b = result.nextBullet;
      cont = true;
      doc.addPage("a4", "landscape");
      fontReady();
    }
  }

  const out = join(OUT_DIR, manual.pdfFile);
  writeFileSync(out, Buffer.from(doc.output("arraybuffer")));
  console.log("wrote", out, `(${manual.sections.length + 1}+ pages, landscape A4)`);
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
    await buildManualPdf(manual, fontFile, fontB64);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
