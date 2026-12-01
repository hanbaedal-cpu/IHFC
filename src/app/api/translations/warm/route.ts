import { requireAdmin } from "@/lib/auth";
import { jsonError } from "@/lib/utils";
import { ensureTranslationCache } from "@/lib/i18n/warm";

export async function POST() {
  const admin = await requireAdmin();
  if (!admin) return jsonError("권한이 없습니다.", 401);

  try {
    await ensureTranslationCache();
    return Response.json({ ok: true });
  } catch (error) {
    console.error(error);
    return jsonError("번역 캐시 갱신에 실패했습니다.", 500);
  }
}