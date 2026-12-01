import { requireAdmin } from "@/lib/auth";
import { saveGalleryUpload } from "@/lib/gallery-storage";
import { jsonError } from "@/lib/utils";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return jsonError("권한이 없습니다.", 401);

  try {
    const formData = await request.formData();
    const raw = formData.get("file");
    if (!raw || !(raw instanceof File)) {
      return jsonError("파일을 선택해 주세요.", 400);
    }
    const { publicUrl, fileName } = await saveGalleryUpload(raw);
    return Response.json({ ok: true, url: publicUrl, fileName });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "업로드에 실패했습니다.";
    return jsonError(message, 400);
  }
}