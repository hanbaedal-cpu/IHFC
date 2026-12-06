import { connectDB } from "@/lib/mongodb";
import { GalleryAsset } from "@/models/GalleryAsset";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

/**
 * lean()은 Mongoose 형변환을 거치지 않아 data가 BSON Binary로 올 수 있다.
 * Buffer/Uint8Array/ArrayBuffer/Binary(.buffer)/{data:[...]} 형태를 모두 Buffer로 정규화한다.
 */
function assetToBuffer(data: unknown): Buffer {
  if (Buffer.isBuffer(data)) return data;
  if (data instanceof Uint8Array) return Buffer.from(data);
  if (data instanceof ArrayBuffer) return Buffer.from(data);
  if (data && typeof data === "object") {
    const holder = data as { buffer?: unknown; data?: unknown };
    if (holder.buffer !== undefined) return assetToBuffer(holder.buffer);
    if (Array.isArray(holder.data)) return Buffer.from(holder.data);
  }
  return Buffer.alloc(0);
}

export async function GET(request: Request, { params }: Params) {
  const { id } = await params;
  if (!/^[a-f0-9]{24}$/i.test(id)) {
    return new Response("Not found", { status: 404 });
  }

  await connectDB();
  const asset = await GalleryAsset.findById(id).lean();
  if (!asset) {
    return new Response("Not found", { status: 404 });
  }

  const buffer = assetToBuffer(asset.data);
  if (buffer.length === 0) {
    return new Response("Not found", { status: 404 });
  }

  const body = new Uint8Array(buffer);
  const mime = asset.mimeType || "application/octet-stream";
  const wantDownload =
    new URL(request.url).searchParams.get("download") === "1";
  const headers: Record<string, string> = {
    "Content-Type": mime,
    "Cache-Control": wantDownload
      ? "no-store"
      : "public, max-age=31536000, immutable",
    "Content-Length": String(body.byteLength),
  };
  if (wantDownload) {
    const ext =
      mime.includes("png")
        ? "png"
        : mime.includes("webp")
          ? "webp"
          : mime.includes("gif")
            ? "gif"
            : "jpg";
    headers["Content-Disposition"] = `attachment; filename="gallery-${id}.${ext}"`;
  }

  return new Response(body, { headers });
}
