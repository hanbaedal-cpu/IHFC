import { MMS_IMAGE_MAX_BYTES, isJpegBytes } from "@/lib/sms-bytes";

/** 200KB 초과 시 목표 용량 (199KB) */
export const MMS_IMAGE_TARGET_BYTES = 199 * 1024;

const ACCEPTED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/pjpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/bmp",
  "image/x-ms-bmp",
]);

function jpegOutputName(fileName: string) {
  const base = fileName.replace(/\.[^./\\]+$/i, "").trim() || "mms";
  return `${base}.jpg`;
}

function looksLikeImage(file: File) {
  if (file.type && ACCEPTED_IMAGE_TYPES.has(file.type.toLowerCase())) return true;
  return /\.(jpe?g|png|webp|gif|bmp)$/i.test(file.name);
}

async function encodeJpegFromBitmap(
  bitmap: ImageBitmap,
  targetBytes: number
): Promise<File> {
  const longEdge = Math.max(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("이미지 변환을 준비하지 못했습니다.");
  }

  // 큰 원본은 첫 시도부터 살짝 줄여 JPG 목표 용량에 빨리 접근
  const pixelCount = Math.max(1, bitmap.width * bitmap.height);
  let scale = Math.min(1, Math.sqrt((1_600_000) / pixelCount));
  if (!Number.isFinite(scale) || scale <= 0) scale = 1;

  let best: Blob | null = null;

  for (let attempt = 0; attempt < 14; attempt++) {
    const edge = Math.max(480, Math.floor(longEdge * scale));
    const w = Math.max(1, Math.round((bitmap.width / longEdge) * edge));
    const h = Math.max(1, Math.round((bitmap.height / longEdge) * edge));
    canvas.width = w;
    canvas.height = h;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(bitmap, 0, 0, w, h);

    const quality = Math.max(0.42, 0.88 - attempt * 0.04);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", quality)
    );
    if (blob) {
      if (!best || blob.size < best.size) best = blob;
      if (blob.size <= targetBytes) {
        return new File([blob], "mms.jpg", {
          type: "image/jpeg",
          lastModified: Date.now(),
        });
      }
    }
    scale *= 0.82;
  }

  if (best && best.size <= MMS_IMAGE_MAX_BYTES) {
    return new File([best], "mms.jpg", {
      type: "image/jpeg",
      lastModified: Date.now(),
    });
  }

  throw new Error(
    `이미지를 ${Math.floor(targetBytes / 1024)}KB 이하 JPG로 맞추지 못했습니다. 더 작은 사진을 선택해 주세요.`
  );
}

export type PrepareMmsImageResult = {
  file: File;
  converted: boolean;
  compressed: boolean;
};

/**
 * 솔라피 MMS용으로 이미지를 JPG로 맞춥니다.
 * - PNG/WebP/GIF/BMP 등 → JPG 변환
 * - 200KB 초과 → 199KB 이하로 압축
 * - 이미 JPG이고 200KB 이하면 원본 유지(.jpg 이름만 정리)
 */
export async function prepareMmsImageFile(
  file: File
): Promise<PrepareMmsImageResult> {
  if (!looksLikeImage(file)) {
    throw new Error("이미지 파일(JPG, PNG, WebP, GIF, BMP)만 첨부할 수 있습니다.");
  }

  if (typeof createImageBitmap === "undefined") {
    throw new Error("이 브라우저에서는 이미지 변환을 지원하지 않습니다.");
  }

  const head = new Uint8Array(await file.slice(0, 3).arrayBuffer());
  const alreadyJpeg =
    isJpegBytes(head) ||
    file.type === "image/jpeg" ||
    file.type === "image/jpg" ||
    file.type === "image/pjpeg";

  if (alreadyJpeg && file.size <= MMS_IMAGE_MAX_BYTES) {
    const named =
      file.name.toLowerCase().endsWith(".jpg") ||
      file.name.toLowerCase().endsWith(".jpeg")
        ? file
        : new File([file], jpegOutputName(file.name), {
            type: "image/jpeg",
            lastModified: file.lastModified,
          });
    return { file: named, converted: false, compressed: false };
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("이미지를 읽지 못했습니다. 다른 파일을 선택해 주세요.");
  }

  try {
    const target =
      alreadyJpeg && file.size > MMS_IMAGE_MAX_BYTES
        ? MMS_IMAGE_TARGET_BYTES
        : Math.min(MMS_IMAGE_TARGET_BYTES, MMS_IMAGE_MAX_BYTES);
    const out = await encodeJpegFromBitmap(bitmap, target);
    const renamed = new File([out], jpegOutputName(file.name), {
      type: "image/jpeg",
      lastModified: Date.now(),
    });
    return {
      file: renamed,
      converted: !alreadyJpeg,
      compressed:
        file.size > MMS_IMAGE_MAX_BYTES || renamed.size + 1024 < file.size,
    };
  } finally {
    bitmap.close();
  }
}

/** @deprecated prepareMmsImageFile 사용 */
export async function compressMmsJpegFile(file: File): Promise<File> {
  const result = await prepareMmsImageFile(file);
  return result.file;
}
