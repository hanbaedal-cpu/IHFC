import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { jsonError } from "@/lib/utils";
import {
  getFacilitiesForLocale,
  resetFacilities,
  saveFacilities,
} from "@/models/StaticBundle";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

const itemSchema = z.object({
  name: z.string().trim().min(1, "이름은 필수입니다."),
  size: z.string().trim().default(""),
  desc: z.string().trim().default(""),
  image: z.string().trim().default(""),
});

/** 한국어 원문 시설 카드 목록 (공개 페이지와 동일 데이터) */
export async function GET() {
  const items = await getFacilitiesForLocale("ko");
  return Response.json({ items });
}

export async function PUT(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return jsonError("권한이 없습니다.", 401);
  try {
    const body = z
      .object({ items: z.array(itemSchema).min(1).max(40) })
      .parse(await request.json());
    await saveFacilities(body.items);
    return Response.json({ ok: true });
  } catch (err) {
    console.error("facilities PUT", err);
    return jsonError("시설 카드 저장에 실패했습니다.", 400);
  }
}

/** 편집 내용을 버리고 기본값으로 복구 */
export async function DELETE() {
  const admin = await requireAdmin();
  if (!admin) return jsonError("권한이 없습니다.", 401);
  await resetFacilities();
  return Response.json({ ok: true });
}
