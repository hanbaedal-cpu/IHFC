import { requireAdmin } from "@/lib/auth";
import { syncSettlementsFromFunein } from "@/lib/funein-settlement-sync";
import { jsonError } from "@/lib/utils";

export async function POST(request: Request) {
  const session = await requireAdmin();
  if (!session) return jsonError("권한이 없습니다.", 401);

  try {
    const { searchParams } = new URL(request.url);
    const months = Number(searchParams.get("months") || "6");
    const result = await syncSettlementsFromFunein({
      months: Number.isFinite(months) ? months : 6,
    });
    if (!result.ok) {
      return jsonError(result.notes.join(" ") || "동기화 실패", 502);
    }
    return Response.json(result);
  } catch (error) {
    console.error(error);
    return jsonError(
      error instanceof Error
        ? error.message
        : "정산 동기화 중 오류가 발생했습니다.",
      500
    );
  }
}
