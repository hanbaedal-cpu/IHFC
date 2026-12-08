import { z } from "zod";
import { connectDB } from "@/lib/mongodb";
import { requireSystem } from "@/lib/auth";
import { VisitLog } from "@/models/VisitLog";
import { jsonError } from "@/lib/utils";

export async function POST(request: Request) {
  try {
    const body = z
      .object({
        path: z.string().min(1),
        visitorId: z.string().max(64).optional(),
      })
      .parse(await request.json());
    const admin = await requireSystem();
    const visitorType = admin ? "admin" : "guest";

    await connectDB();
    await VisitLog.create({
      path: body.path,
      visitorType,
      visitorId: body.visitorId || "",
      username: admin?.username || "",
      userAgent: request.headers.get("user-agent") || "",
    });
    return Response.json({ ok: true });
  } catch {
    return Response.json({ ok: false }, { status: 200 });
  }
}

export async function GET(request: Request) {
  const admin = await requireSystem();
  if (!admin) return jsonError("권한이 없습니다.", 401);

  await connectDB();
  const { searchParams } = new URL(request.url);
  const limit = Math.min(Number(searchParams.get("limit") || 100), 500);
  const items = await VisitLog.find().sort({ createdAt: -1 }).limit(limit).lean();
  return Response.json({ items });
}

export async function DELETE() {
  const admin = await requireSystem();
  if (!admin) return jsonError("권한이 없습니다.", 401);
  await connectDB();
  await VisitLog.deleteMany({});
  return Response.json({ ok: true });
}
