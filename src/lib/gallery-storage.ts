import { connectDB } from "@/lib/mongodb";
import { GalleryAsset } from "@/models/GalleryAsset";
import { Gallery } from "@/models/Gallery";
import { Popup } from "@/models/Popup";
import { PageContent } from "@/models/PageContent";
import { SiteSettings } from "@/models/SiteSettings";
import { StaticBundle } from "@/models/StaticBundle";

const MEDIA_PREFIX = "/api/gallery/media/";
/** Render 등 배포 환경 요청 본문 여유를 고려 */
const MAX_BYTES = 5 * 1024 * 1024;

const EXT_BY_MIME: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

/** 파일 앞부분(매직 바이트)으로 실제 이미지 형식을 판별합니다. */
export function sniffImageMime(buf: Buffer): string | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf.subarray(1, 4).toString("ascii") === "PNG"
  ) {
    return "image/png";
  }
  if (buf.length >= 6 && buf.subarray(0, 3).toString("ascii") === "GIF") {
    return "image/gif";
  }
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}

export function isGalleryMediaUrl(url: string) {
  return url.startsWith(MEDIA_PREFIX);
}

export function galleryMediaIdFromUrl(url: string): string | null {
  if (!isGalleryMediaUrl(url)) return null;
  const id = url.slice(MEDIA_PREFIX.length).split(/[?#]/)[0];
  if (!id || !/^[a-f0-9]{24}$/i.test(id)) return null;
  return id;
}

/** 다른 곳(갤러리 항목·팝업·페이지·홈 설정·시설 안내)에서 같은 이미지를 쓰는지 확인 */
async function isGalleryAssetInUse(publicUrl: string): Promise<boolean> {
  const checks = await Promise.all([
    Gallery.exists({ imageUrl: publicUrl }),
    Popup.exists({ imageUrl: publicUrl }),
    PageContent.exists({ imageUrl: publicUrl }),
    SiteSettings.exists({
      $or: [
        { heroImageUrl: publicUrl },
        { aboutImageUrl: publicUrl },
        { locationMapUrl: publicUrl },
      ],
    }),
    StaticBundle.exists({ "items.image": publicUrl }),
  ]);
  return checks.some(Boolean);
}

/**
 * 업로드 파일을 삭제합니다. 다른 곳에서 아직 쓰는 이미지는 삭제하지 않습니다.
 * (호출 전에 해당 갤러리 항목은 이미 수정/삭제된 상태여야 합니다.)
 */
export async function deleteGalleryUploadFile(publicUrl: string) {
  const id = galleryMediaIdFromUrl(publicUrl);
  if (!id) return;
  await connectDB();
  if (await isGalleryAssetInUse(publicUrl)) return;
  await GalleryAsset.findByIdAndDelete(id);
}

export async function saveGalleryUpload(
  file: File
): Promise<{ publicUrl: string; fileName: string }> {
  if (file.size > MAX_BYTES) {
    throw new Error("파일 크기는 5MB 이하여야 합니다.");
  }
  if (file.size === 0) {
    throw new Error("빈 파일입니다. 다른 파일을 선택해 주세요.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const mimeType = sniffImageMime(buffer);
  if (!mimeType) {
    throw new Error("JPEG, PNG, WebP, GIF만 업로드할 수 있습니다.");
  }

  await connectDB();
  const fileName = file.name || `gallery${EXT_BY_MIME[mimeType]}`;
  const asset = await GalleryAsset.create({
    mimeType,
    originalName: fileName,
    size: buffer.length,
    data: buffer,
  });

  return {
    publicUrl: `${MEDIA_PREFIX}${asset._id.toString()}`,
    fileName,
  };
}
