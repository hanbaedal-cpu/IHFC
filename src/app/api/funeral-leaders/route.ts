import { z } from "zod";
import { connectDB } from "@/lib/mongodb";
import { requireAdmin } from "@/lib/auth";
import { FuneralLeader } from "@/models/FuneralLeader";
import { jsonError, normalizePhone } from "@/lib/utils";
import { isPlaceholderName } from "@/lib/leader-import";

export const runtime = "nodejs";

const schema = z.object({
  name: z.string().trim().min(1, "이름을 입력해 주세요.").max(50),
  phone: z.string().min(1, "연락처를 입력해 주세요.").max(20),
  company: z.string().trim().max(100).optional(),
  memo: z.string().max(500).optional(),
  reference: z.string().max(1000).optional(),
  /** 확인 후 중복 표시를 끄거나 켤 때 */
  duplicate: z.boolean().optional(),
  active: z.boolean().optional(),
});

function validPhone(raw: string) {
  const phone = normalizePhone(raw);
  return phone.length >= 10 && phone.length <= 11 ? phone : null;
}

function errorMessage(error: unknown, fallback: string) {
  if (error instanceof z.ZodError) {
    return error.issues[0]?.message || "입력값을 확인해 주세요.";
  }
  const code = (error as { code?: number } | null)?.code;
  if (code === 11000) return "이미 등록된 연락처입니다.";
  return fallback;
}

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return jsonError("권한이 없습니다.", 401);
  await connectDB();
  const items = await FuneralLeader.find().sort({ name: 1, createdAt: -1 }).lean();
  return Response.json({ items });
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return jsonError("권한이 없습니다.", 401);
  try {
    const body = schema.parse(await request.json());
    const phone = validPhone(body.phone);
    if (!phone) return jsonError("연락처 형식이 올바르지 않습니다.");
    await connectDB();
    const item = await FuneralLeader.create({
      name: body.name,
      phone,
      company: body.company || "",
      memo: body.memo || "",
      reference: body.reference || "",
      duplicate: body.duplicate ?? false,
      active: body.active ?? true,
    });
    return Response.json({ ok: true, item });
  } catch (error) {
    console.error(error);
    return jsonError(errorMessage(error, "등록에 실패했습니다."), 400);
  }
}

export async function PUT(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return jsonError("권한이 없습니다.", 401);
  try {
    const body = schema.extend({ id: z.string() }).parse(await request.json());
    const phone = validPhone(body.phone);
    if (!phone) return jsonError("연락처 형식이 올바르지 않습니다.");
    await connectDB();
    const update: Record<string, unknown> = {
      name: body.name,
      phone,
      company: body.company || "",
      memo: body.memo || "",
      reference: body.reference || "",
      active: body.active ?? true,
    };
    if (body.duplicate !== undefined) {
      update.duplicate = body.duplicate;
      // 중복 표시를 끄면(확인 완료) 이름 상이/이름 확인 표시도 함께 해제
      if (!body.duplicate) {
        update.nameConflict = false;
      }
    }
    // 'ㅇㅇㅇ' 등을 실제 이름으로 고쳤다면 '이름 확인' 표시 해제
    if (!isPlaceholderName(body.name)) update.nameMissing = false;
    const item = await FuneralLeader.findByIdAndUpdate(
      body.id,
      update,
      { returnDocument: "after" }
    );
    if (!item) return jsonError("상조팀장을 찾을 수 없습니다.", 404);
    return Response.json({ ok: true, item });
  } catch (error) {
    console.error(error);
    return jsonError(errorMessage(error, "수정에 실패했습니다."), 400);
  }
}

export async function DELETE(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return jsonError("권한이 없습니다.", 401);
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return jsonError("id가 필요합니다.");
  await connectDB();
  await FuneralLeader.findByIdAndDelete(id);
  return Response.json({ ok: true });
}
