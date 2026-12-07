import { z } from "zod";
import { connectDB } from "@/lib/mongodb";
import { FuneralLeader } from "@/models/FuneralLeader";
import { jsonError } from "@/lib/utils";

export const runtime = "nodejs";

const schema = z.object({
  token: z.string().trim().min(8).max(80),
  action: z.enum(["agree", "decline"]),
});

export async function POST(request: Request) {
  try {
    const body = schema.parse(await request.json());
    await connectDB();

    const leader = await FuneralLeader.findOne({ consentToken: body.token });
    if (!leader || leader.active === false) {
      return jsonError("유효하지 않거나 만료된 동의 링크입니다.", 404);
    }

    const agreed = body.action === "agree";
    leader.adConsent = agreed;
    leader.adConsentAt = new Date();
    leader.adConsentSource = "link";
    await leader.save();

    return Response.json({
      ok: true,
      status: agreed ? "agreed" : "declined",
      message: agreed
        ? "광고성 문자 수신에 동의해 주셔서 감사합니다."
        : "광고성 문자 수신을 거부 처리했습니다.",
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return jsonError(error.issues[0]?.message || "요청이 올바르지 않습니다.");
    }
    console.error(error);
    return jsonError("처리 중 오류가 발생했습니다.", 500);
  }
}
