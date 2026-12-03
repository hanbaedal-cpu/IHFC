import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { jsonError } from "@/lib/utils";
import {
  getGuideStepsForLocale,
  resetGuideSteps,
  saveGuideSteps,
} from "@/models/StaticBundle";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

const itemSchema = z.object({
  meta: z.string().trim().default(""),
  title: z.string().trim().min(1, "단계 제목은 필수입니다."),
  items: z.array(z.string().trim()).default([]),
});

/** 한국어 원문 이용안내 단계 목록 (공개 페이지와 동일 데이터) */
export async function GET() {
  const items = await getGuideStepsForLocale("ko");
  return Response.json({ items });
}

export async function PUT(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return jsonError("권한이 없습니다.", 401);
  try {
    const body = z
      .object({ items: z.array(itemSchema).min(1).max(20) })
      .parse(await request.json());
    const items = body.items.map((s) => ({
      ...s,
      items: s.items.filter((line) => line.length > 0),
    }));
    await saveGuideSteps(items);
    return Response.json({ ok: true });
  } catch (err) {
    console.error("guide-steps PUT", err);
    return jsonError("이용안내 저장에 실패했습니다. (단계 제목은 필수입니다)", 400);
  }
}

/** 편집 내용을 버리고 기본값으로 복구 */
export async function DELETE() {
  const admin = await requireAdmin();
  if (!admin) return jsonError("권한이 없습니다.", 401);
  await resetGuideSteps();
  return Response.json({ ok: true });
}
