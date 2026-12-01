import { connectDB } from "@/lib/mongodb";
import { GalleryAsset } from "@/models/GalleryAsset";

const MEDIA_PREFIX = "/api/gallery/media/";
/** Render 등 배포 환경 요청 본문 여유를 고려 */
const MAX_BYTES = 5 * 1024 * 1024;

const ALLOWED: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

export function isGalleryMediaUrl(url: string) {
  return url.startsWith(MEDIA_PREFIX);
}

export function galleryMediaIdFromUrl(url: string): string | null {
  if (!isGalleryMediaUrl(url)) return null;
  const id = url.slice(MEDIA_PREFIX.length).split(/[?#]/)[0];
  if (!id || !/^[a-f0-9]{24}$/i.test(id)) return null;
  return id;
}

export async function deleteGalleryUploadFile(publicUrl: string) {
  const id = galleryMediaIdFromUrl(publicUrl);
  if (!id) return;
  await connectDB();
  await GalleryAsset.findByIdAndDelete(id);
}

export async function saveGalleryUpload(
  file: File
): Promise<{ publicUrl: string; fileName: string }> {
  if (file.size > MAX_BYTES) {
    throw new Error("파일 크기는 5MB 이하여야 합니다.");
  }
  const ext = ALLOWED[file.type];
  if (!ext) {
    throw new Error("JPEG, PNG, WebP, GIF만 업로드할 수 있습니다.");
  }

  await connectDB();
  const buffer = Buffer.from(await file.arrayBuffer());
  const fileName = file.name || `gallery${ext}`;
  const asset = await GalleryAsset.create({
    mimeType: file.type,
    originalName: fileName,
    size: buffer.length,
    data: buffer,
  });

  return {
    publicUrl: `${MEDIA_PREFIX}${asset._id.toString()}`,
    fileName,
  };
}