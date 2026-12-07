import { GALLERY_UPLOAD_MAX_BYTES } from "@/lib/gallery-upload-limit";

function galleryOutputName(fileName: string, ext: string) {
  const base = fileName.replace(/\.[^./\\]+$/i, "").trim() || "gallery";
  return `${base}${ext}`;
}

function canvasSupportsWebp() {
  if (typeof document === "undefined") return false;
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  return canvas.toDataURL("image/webp").startsWith("data:image/webp");
}

const WEBP_OK = typeof window !== "undefined" ? canvasSupportsWebp() : false;

/**
 * 5MB 초과 정지 이미지는 업로드 전 브라우저에서 줄여 전송 시간·서버 처리를 줄입니다.
 * GIF·이미 5MB 이하는 그대로 둡니다.
 */
export async function compressGalleryImageFile(file: File): Promise<File> {
  const max = GALLERY_UPLOAD_MAX_BYTES;
  if (file.size <= max || file.type === "image/gif") {
    return file;
  }

  if (typeof createImageBitmap === "undefined") {
    return file;
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return file;
  }

  const longEdge = Math.max(bitmap.width, bitmap.height);
  const useWebp =
    WEBP_OK &&
    (file.type === "image/png" || file.type === "image/webp");
  const outputMime = useWebp ? "image/webp" : "image/jpeg";
  const outputExt = useWebp ? ".webp" : ".jpg";

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    return file;
  }

  let scale = Math.min(1, Math.sqrt((max * 0.92) / file.size) * 1.08);

  try {
    for (let attempt = 0; attempt < 10; attempt++) {
      const edge = Math.max(640, Math.floor(longEdge * scale));
      const w = Math.max(1, Math.round((bitmap.width / longEdge) * edge));
      const h = Math.max(1, Math.round((bitmap.height / longEdge) * edge));
      canvas.width = w;
      canvas.height = h;
      ctx.drawImage(bitmap, 0, 0, w, h);

      const quality = Math.max(0.52, 0.9 - attempt * 0.05);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, outputMime, quality)
      );
      if (blob && blob.size <= max) {
        return new File([blob], galleryOutputName(file.name, outputExt), {
          type: outputMime,
          lastModified: file.lastModified,
        });
      }
      scale *= 0.84;
    }
  } finally {
    bitmap.close();
  }

  return file;
}