import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import {
  syncSettlementsFromFunein,
  upsertFuneinSettlementItems,
} from "@/lib/funein-settlement-sync";
import { hasFuneinCredentials } from "@/lib/funein-sync";
import { jsonError } from "@/lib/utils";

const importSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.union([z.string(), z.number()]),
        funeral_name: z.string().optional(),
        room_name: z.string().optional(),
        leave_at: z.string().nullable().optional(),
        additional_etc1: z.string().nullable().optional(),
        cate_sum_1: z.number().nullable().optional(),
        cate_sum_2: z.number().nullable().optional(),
        cate_sum_3: z.number().nullable().optional(),
        total_sum: z.number().nullable().optional(),
        discount: z.number().nullable().optional(),
        binso_discount_payment: z.number().nullable().optional(),
        card: z.number().nullable().optional(),
        cash: z.number().nullable().optional(),
      })
    )
    .min(1)
    .max(500),
});

/**
 * POST /api/settlements/sync
 * - 기본: Render FUNEIN_USERNAME/PASSWORD로 funein 상가별 정산 동기화
 * - body.items 있으면: 브라우저에서 수집한 JSON을 DB에 저장
 */
export async function POST(request: Request) {
  const session = await requireAdmin();
  if (!session) return jsonError("권한이 없습니다.", 401);

  try {
    const contentType = request.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const raw = await request.json().catch(() => null);
      if (raw && Array.isArray(raw.items)) {
        const body = importSchema.parse(raw);
        const result = await upsertFuneinSettlementItems(body.items);
        return Response.json({
          ok: true,
          ...result,
          notes: [
            `가져오기 완료: 신규 ${result.created}건, 갱신 ${result.updated}건` +
              (result.skipped ? `, 건너뜀 ${result.skipped}건` : "") +
              " (동일 funeral id는 중복 생성하지 않음)",
          ],
        });
      }
    }

    if (!hasFuneinCredentials()) {
      return jsonError(
        "Render에 FUNEIN_USERNAME/PASSWORD가 없습니다. 환경변수를 확인해 주세요.",
        502
      );
    }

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
    if (error instanceof z.ZodError) {
      return jsonError("정산 데이터 형식이 올바르지 않습니다.");
    }
    console.error(error);
    return jsonError(
      error instanceof Error
        ? error.message
        : "정산 동기화 중 오류가 발생했습니다.",
      500
    );
  }
}
