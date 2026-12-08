import { z } from "zod";
import { requireSystem } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { FuneralLeader } from "@/models/FuneralLeader";
import { KakaoLog } from "@/models/KakaoLog";
import { jsonError } from "@/lib/utils";
import {
  listKakaoAlimtalkTemplates,
  listKakaoChannels,
  resolveKakaoPfId,
  sendKakaoMessage,
} from "@/lib/kakao";

export const runtime = "nodejs";
export const maxDuration = 120;

const sendSchema = z.object({
  kind: z.enum(["CTA", "ATA"]),
  text: z.string().optional(),
  templateId: z.string().optional(),
  pfId: z.string().optional(),
  variables: z.record(z.string(), z.string()).optional(),
  adFlag: z.boolean().optional(),
  disableSms: z.boolean().optional(),
  target: z.enum(["selected", "all"]),
  leaderIds: z.array(z.string()).optional(),
});

/** 로그 + 채널/템플릿 메타 */
export async function GET() {
  const admin = await requireSystem();
  if (!admin) return jsonError("권한이 없습니다.", 401);

  await connectDB();
  const [logs, channels] = await Promise.all([
    KakaoLog.find().sort({ createdAt: -1 }).limit(50).lean(),
    listKakaoChannels().catch((error) => ({
      mockMode: true as const,
      channels: [] as Array<{
        channelId: string;
        searchId: string;
        phoneNumber?: string;
      }>,
      error: error instanceof Error ? error.message : "채널 조회 실패",
    })),
  ]);

  const defaultPfId = resolveKakaoPfId(
    channels.channels[0]?.channelId || null
  );

  let templates: Awaited<ReturnType<typeof listKakaoAlimtalkTemplates>> = {
    mockMode: true,
    templates: [],
  };
  try {
    templates = await listKakaoAlimtalkTemplates(
      defaultPfId || channels.channels[0]?.channelId
    );
  } catch (error) {
    templates = {
      mockMode: true,
      templates: [],
    };
    void error;
  }

  return Response.json({
    items: logs,
    meta: {
      defaultPfId,
      envPfId: (process.env.SOLAPI_KAKAO_PF_ID || "").trim(),
      channels: channels.channels,
      channelsError:
        "error" in channels ? String(channels.error || "") : "",
      templates: templates.templates,
      mockMode: channels.mockMode,
    },
  });
}

export async function DELETE(request: Request) {
  const admin = await requireSystem();
  if (!admin) return jsonError("권한이 없습니다.", 401);
  const id = new URL(request.url).searchParams.get("id");
  await connectDB();
  if (id) await KakaoLog.findByIdAndDelete(id);
  else await KakaoLog.deleteMany({});
  return Response.json({ ok: true });
}

export async function POST(request: Request) {
  const admin = await requireSystem();
  if (!admin) return jsonError("권한이 없습니다.", 401);

  try {
    const body = sendSchema.parse(await request.json());
    await connectDB();

    const candidates = await FuneralLeader.find(
      body.target === "all"
        ? { active: true }
        : { _id: { $in: body.leaderIds ?? [] }, active: true }
    ).lean();

    if (!candidates.length) {
      return jsonError(
        body.target === "all"
          ? "발송할 상조팀장이 없습니다."
          : "발송할 상조팀장을 선택해 주세요.",
        400
      );
    }

    // 광고성 카카오(친구톡 기본)는 동의·비차단만
    const requireConsent = body.kind === "CTA" && (body.adFlag ?? true);
    const leaders = requireConsent
      ? candidates.filter((l) => l.adConsent === true && !l.smsBlocked)
      : candidates.filter((l) => !l.smsBlocked);

    const skipped = candidates.length - leaders.length;
    if (!leaders.length) {
      return jsonError(
        requireConsent
          ? "발송 가능한 대상이 없습니다. 광고 수신 동의·수신차단을 확인해 주세요."
          : "발송 가능한 대상이 없습니다. (수신차단 제외)",
        400
      );
    }

    const result = await sendKakaoMessage({
      to: leaders.map((l) => l.phone),
      kind: body.kind,
      text: body.text,
      templateId: body.templateId,
      pfId: body.pfId,
      variables: body.variables,
      adFlag: body.adFlag,
      disableSms: body.disableSms,
      sentBy: admin.username,
      leaderIds: leaders.map((l) => String(l._id)),
    });

    return Response.json({
      ok: true,
      result: {
        ...result,
        skipped,
        providerMessage:
          skipped > 0
            ? `${result.providerMessage} (제외 ${skipped}명)`
            : result.providerMessage,
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return jsonError(error.issues[0]?.message || "입력값을 확인해 주세요.");
    }
    console.error(error);
    return jsonError(
      error instanceof Error ? error.message : "카카오톡 발송에 실패했습니다.",
      400
    );
  }
}
