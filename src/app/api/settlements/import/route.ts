import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { upsertFuneinSettlementItems } from "@/lib/funein-settlement-sync";
import { jsonError } from "@/lib/utils";

const itemSchema = z.object({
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
});

const bodySchema = z.object({
  items: z.array(itemSchema).min(1).max(500),
});

/** 브라우저/수동으로 수집한 funein 정산 JSON을 DB에 저장 */
export async function POST(request: Request) {
  const session = await requireAdmin();
  if (!session) return jsonError("권한이 없습니다.", 401);

  try {
    const body = bodySchema.parse(await request.json());
    const result = await upsertFuneinSettlementItems(body.items);
    return Response.json({
      ok: true,
      ...result,
      notes: [
        `가져오기 완료: ${result.upserted}건 반영` +
          (result.skipped ? `, ${result.skipped}건 건너뜀` : ""),
      ],
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return jsonError("정산 데이터 형식이 올바르지 않습니다.");
    }
    console.error(error);
    return jsonError("정산 가져오기 중 오류가 발생했습니다.", 500);
  }
}
