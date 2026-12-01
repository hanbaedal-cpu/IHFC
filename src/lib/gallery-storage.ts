import { randomBytes } from "crypto";
import { mkdir, unlink, writeFile } from "fs/promises";
import path from "path";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads", "gallery");
const PUBLIC_PREFIX = "/uploads/gallery/";
const MAX_BYTES = 8 * 1024 * 1024;

const ALLOWED: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

export function isGalleryUploadPath(url: string) {
  return url.startsWith(PUBLIC_PREFIX);
}

export function galleryUploadAbsolutePath(publicUrl: string) {
  if (!isGalleryUploadPath(publicUrl)) return null;
  const name = path.basename(publicUrl);
  if (!name || name.includes("..")) return null;
  return path.join(UPLOAD_DIR, name);
}

export async function deleteGalleryUploadFile(publicUrl: string) {
  const abs = galleryUploadAbsolutePath(publicUrl);
  if (!abs) return;
  try {
    await unlink(abs);
  } catch {
    /* 이미 없음 */
  }
}

export async function saveGalleryUpload(
  file: File
): Promise<{ publicUrl: string; fileName: string }> {
  if (file.size > MAX_BYTES) {
    throw new Error("파일 크기는 8MB 이하여야 합니다.");
  }
  const ext = ALLOWED[file.type];
  if (!ext) {
    throw new Error("JPEG, PNG, WebP, GIF만 업로드할 수 있습니다.");
  }

  await mkdir(UPLOAD_DIR, { recursive: true });
  const fileName = `${Date.now()}-${randomBytes(6).toString("hex")}${ext}`;
  const abs = path.join(UPLOAD_DIR, fileName);
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(abs, buffer);

  return { publicUrl: `${PUBLIC_PREFIX}${fileName}`, fileName };
}