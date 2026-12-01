import { connectDB } from "@/lib/mongodb";
import { GalleryAsset } from "@/models/GalleryAsset";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;
  if (!/^[a-f0-9]{24}$/i.test(id)) {
    return new Response("Not found", { status: 404 });
  }

  await connectDB();
  const asset = await GalleryAsset.findById(id).lean();
  if (!asset || !asset.data) {
    return new Response("Not found", { status: 404 });
  }

  const buffer = Buffer.isBuffer(asset.data)
    ? asset.data
    : Buffer.from(asset.data as ArrayBuffer);
  const body = new Uint8Array(buffer);

  return new Response(body, {
    headers: {
      "Content-Type": asset.mimeType || "application/octet-stream",
      "Cache-Control": "public, max-age=31536000, immutable",
      "Content-Length": String(body.byteLength),
    },
  });
}