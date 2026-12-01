import { requireAdmin } from "@/lib/auth";
import { jsonError } from "@/lib/utils";
import { regenerateAllTranslations } from "@/lib/i18n/backfill";

/** settings·pages·시설/이용 정적 번들 DB 번역 재생성 */
export async function POST() {
  const admin = await requireAdmin();
  if (!admin) return jsonError("권한이 없습니다.", 401);

  try {
    await regenerateAllTranslations(true);
    return Response.json({ ok: true });
  } catch (error) {
    console.error(error);
    return jsonError("번역 저장에 실패했습니다.", 500);
  }
}