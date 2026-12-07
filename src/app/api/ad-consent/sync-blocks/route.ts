import { requireAdmin } from "@/lib/auth";
import { syncSolapiBlocksToLeaders } from "@/lib/solapi-blocks";
import { jsonError } from "@/lib/utils";

export const runtime = "nodejs";
export const maxDuration = 60;

/** 솔라피 수신차단 목록 → MongoDB 동기화 */
export async function POST() {
  const admin = await requireAdmin();
  if (!admin) return jsonError("권한이 없습니다.", 401);

  try {
    const result = await syncSolapiBlocksToLeaders();
    return Response.json({ ok: true, ...result });
  } catch (error) {
    console.error(error);
    return jsonError(
      error instanceof Error
        ? error.message
        : "수신차단 동기화에 실패했습니다.",
      400
    );
  }
}
