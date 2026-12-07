import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { FuneralLeader } from "@/models/FuneralLeader";
import { SmsLog } from "@/models/SmsLog";
import { getSiteSettings } from "@/models/SiteSettings";
import { sendSms } from "@/lib/sms";
import { jsonError } from "@/lib/utils";

export const runtime = "nodejs";
export const maxDuration = 120;

const fieldsSchema = z.object({
  kind: z.enum(["SMS", "MMS"]),
  text: z.string().min(1, "메시지 내용을 입력해 주세요."),
  subject: z.string().optional(),
  /** "selected": leaderIds 대상, "all": 사용 중인 상조팀장 전체 */
  target: z.enum(["selected", "all"]),
  leaderIds: z.array(z.string()).optional(),
});

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return jsonError("권한이 없습니다.", 401);
  await connectDB();
  const logs = await SmsLog.find().sort({ createdAt: -1 }).limit(50).lean();
  return Response.json({ items: logs });
}

export async function DELETE(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return jsonError("권한이 없습니다.", 401);
  const id = new URL(request.url).searchParams.get("id");
  await connectDB();
  if (id) await SmsLog.findByIdAndDelete(id);
  else await SmsLog.deleteMany({});
  return Response.json({ ok: true });
}

/** multipart/form-data: kind, text, subject, target, leaderIds(JSON), image(JPG) */
export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return jsonError("권한이 없습니다.", 401);

  try {
    const form = await request.formData();
    const body = fieldsSchema.parse({
      kind: form.get("kind"),
      text: String(form.get("text") ?? ""),
      subject: String(form.get("subject") ?? ""),
      target: form.get("target"),
      leaderIds: JSON.parse(String(form.get("leaderIds") ?? "[]")),
    });

    const raw = form.get("image");
    let image: { buffer: Buffer; fileName: string } | null = null;
    if (raw instanceof File && raw.size > 0) {
      image = {
        buffer: Buffer.from(await raw.arrayBuffer()),
        fileName: raw.name || "mms.jpg",
      };
    }

    await connectDB();
    const [leaders, settings] = await Promise.all([
      FuneralLeader.find(
        body.target === "all"
          ? { active: true }
          : { _id: { $in: body.leaderIds ?? [] }, active: true }
      ).lean(),
      getSiteSettings(),
    ]);
    if (!leaders.length) {
      return jsonError(
        body.target === "all"
          ? "발송할 상조팀장이 없습니다. 먼저 상조팀장을 등록해 주세요."
          : "발송할 상조팀장을 선택해 주세요.",
        400
      );
    }

    const result = await sendSms({
      to: leaders.map((l) => l.phone),
      text: body.text,
      kind: body.kind,
      subject: body.subject,
      image,
      sentBy: admin.username,
      leaderIds: leaders.map((l) => String(l._id)),
      brand: {
        siteName: settings.siteName,
        phone: settings.phone,
      },
    });

    return Response.json({ ok: true, result });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return jsonError(error.issues[0]?.message || "입력값을 확인해 주세요.");
    }
    console.error(error);
    return jsonError(
      error instanceof Error ? error.message : "문자 발송에 실패했습니다.",
      400
    );
  }
}
