import { MMS_IMAGE_MAX_BYTES, isJpegBytes } from "@/lib/sms-bytes";

/** 200KB 초과 시 목표 용량 (199KB) */
export const MMS_IMAGE_TARGET_BYTES = 199 * 1024;

function jpegOutputName(fileName: string) {
  const base = fileName.replace(/\.[^./\\]+$/i, "").trim() || "mms";
  return `${base}.jpg`;
}

/**
 * MMS 첨부 JPG가 200KB를 넘으면 브라우저에서 자동 압축해 199KB 이하로 맞춥니다.
 * 이미 한도 이하면 원본을 그대로 반환합니다.
 */
export async function compressMmsJpegFile(file: File): Promise<File> {
  if (file.size <= MMS_IMAGE_MAX_BYTES) return file;

  if (typeof createImageBitmap === "undefined") {
    throw new Error("이 브라우저에서는 이미지 자동 압축을 지원하지 않습니다.");
  }

  const head = new Uint8Array(await file.slice(0, 3).arrayBuffer());
  if (!isJpegBytes(head) && file.type !== "image/jpeg") {
    throw new Error("MMS 이미지는 JPG 파일만 첨부할 수 있습니다.");
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("이미지를 읽지 못했습니다. 다른 JPG를 선택해 주세요.");
  }

  const longEdge = Math.max(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    throw new Error("이미지 압축을 준비하지 못했습니다.");
  }

  const target = MMS_IMAGE_TARGET_BYTES;
  let scale = Math.min(1, Math.sqrt((target * 0.9) / file.size) * 1.05);
  let best: Blob | null = null;

  try {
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
        if (blob.size <= target) {
          return new File([blob], jpegOutputName(file.name), {
            type: "image/jpeg",
            lastModified: Date.now(),
          });
        }
      }
      scale *= 0.82;
    }
  } finally {
    bitmap.close();
  }

  if (best && best.size <= MMS_IMAGE_MAX_BYTES) {
    return new File([best], jpegOutputName(file.name), {
      type: "image/jpeg",
      lastModified: Date.now(),
    });
  }

  throw new Error(
    `이미지를 ${Math.floor(target / 1024)}KB 이하로 줄이지 못했습니다. 더 작은 사진을 선택해 주세요.`
  );
}
