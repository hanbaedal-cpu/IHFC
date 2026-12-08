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
import { SITE_PAGE_MENU, SITE_MANAGE_EXTRA_LINKS } from "../src/lib/site-menu";
import { WORK_MANAGE_LINKS } from "../src/lib/work-menu";
import { MGMT_MANAGE_LINKS } from "../src/lib/mgmt-menu";
import { SYSTEM_UTIL_LINKS } from "../src/lib/system-menu";

/** 교육 자료 1:1 — 소메뉴 라벨이 설명서 섹션 제목에 순서대로 포함되는지 검사 */
function assertManualMenuOrder() {
  const checks: { slug: string; labels: string[] }[] = [
    {
      slug: "homepage",
      labels: SITE_PAGE_MENU.map((m) => m.label),
    },
    {
      slug: "site-manage",
      labels: [
        ...SITE_PAGE_MENU.map((m) => m.label),
        ...SITE_MANAGE_EXTRA_LINKS.map((m) => m.label),
      ],
    },
    {
      slug: "work-manage",
      labels: WORK_MANAGE_LINKS.map((m) => m.label),
    },
    {
      slug: "mgmt-manage",
      labels: MGMT_MANAGE_LINKS.map((m) => m.label),
    },
    {
      slug: "system-ops",
      labels: SYSTEM_UTIL_LINKS.map((m) => m.label),
    },
  ];

  for (const check of checks) {
    const doc = SYSTEM_MANUAL_DOCS.find((d) => d.slug === check.slug);
    if (!doc) throw new Error(`설명서 없음: ${check.slug}`);
    const headings = doc.sections.map((s) => s.heading);
    let from = 0;
    for (const label of check.labels) {
      const idx = headings.findIndex((h, i) => i >= from && h.includes(label));
      if (idx < 0) {
        throw new Error(
          `[1:1 실패] ${check.slug}: 메뉴 「${label}」에 대응하는 섹션이 없거나 순서가 어긋남\n` +
            `섹션: ${headings.join(" | ")}`
        );
      }
      from = idx + 1;
    }
    console.log(`menu-order OK: ${check.slug} (${check.labels.length})`);
  }
}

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

  const paragraphs = section.paragraphs || [];
  const bullets = section.bullets || [];
  const headingText = isContinuation
    ? `${section.heading} (계속)`
    : section.heading;
  const availableTop = top + 4;
  const availableBottom = pageH - bottom;
  const availableH = availableBottom - availableTop;

  type DrawLine = { text: string; size: number; color: [number, number, number]; h: number };

  const linesToDraw: DrawLine[] = [];
  // 화면 매뉴얼과 동일: 본문 12pt, 제목 13.5pt, 문단 사이 빈줄
  const bodySize = 12;
  const headingSize = 13.5;
  doc.setFontSize(headingSize);
  for (const line of wrapLines(doc, headingText, rightW)) {
    linesToDraw.push({
      text: line,
      size: headingSize,
      color: [24, 55, 45],
      h: 7,
    });
  }
  linesToDraw.push({ text: "", size: bodySize, color: [35, 48, 42], h: 3.5 });

  let pIdx = startParagraph;
  let bIdx = startBullet;
  let measured = linesToDraw.reduce((s, l) => s + l.h, 0);
  let fitsAll = true;

  const pushWrapped = (
    wrapped: string[],
    size: number,
    color: [number, number, number],
    lineH: number,
    gapAfter: number
  ) => {
    const need = wrapped.length * lineH + gapAfter;
    if (measured + need > availableH && linesToDraw.length > 2) {
      // 제목만 있는 상태에서 한 블록이 페이지를 넘기면 줄 단위로라도 채움
      if (pIdx === startParagraph && bIdx === startBullet) {
        for (const line of wrapped) {
          if (measured + lineH > availableH) {
            fitsAll = false;
            return false;
          }
          linesToDraw.push({ text: line, size, color, h: lineH });
          measured += lineH;
        }
        fitsAll = false;
        return true;
      }
      fitsAll = false;
      return false;
    }
    for (const line of wrapped) {
      linesToDraw.push({ text: line, size, color, h: lineH });
      measured += lineH;
    }
    linesToDraw.push({ text: "", size, color, h: gapAfter });
    measured += gapAfter;
    return true;
  };

  doc.setFontSize(bodySize);
  while (pIdx < paragraphs.length) {
    const wrapped = wrapLines(doc, paragraphs[pIdx], rightW);
    if (!pushWrapped(wrapped, bodySize, [35, 48, 42], 5.8, 4.2)) break;
    pIdx += 1;
  }
  while (fitsAll && bIdx < bullets.length) {
    const wrapped = wrapLines(doc, `• ${bullets[bIdx]}`, rightW - 1);
    if (!pushWrapped(wrapped, bodySize, [35, 48, 42], 5.6, 2.4)) break;
    bIdx += 1;
  }

  const done = pIdx >= paragraphs.length && bIdx >= bullets.length;
  const center = !isContinuation && done && measured < availableH - 8;
  let y = availableTop + (center ? (availableH - measured) / 2 : 0);

  for (const line of linesToDraw) {
    if (!line.text) {
      y += line.h;
      continue;
    }
    doc.setFontSize(line.size);
    doc.setTextColor(...line.color);
    doc.text(line.text, rightX, y);
    y += line.h;
  }

  return { nextParagraph: pIdx, nextBullet: bIdx, done };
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
  assertManualMenuOrder();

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
