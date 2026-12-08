import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { FuneralLeader } from "@/models/FuneralLeader";
import { getSiteSettings } from "@/models/SiteSettings";
import { sendPersonalizedPlainSms } from "@/lib/sms";
import { composeAdvertisingMessage } from "@/lib/sms-ad";
import { jsonError } from "@/lib/utils";
import {
  buildConsentRequestMessage,
  consentRequestKind,
  matchesSmsReceiveFilter,
  newConsentToken,
  type SmsReceiveFilter,
} from "@/lib/ad-consent";

export const runtime = "nodejs";
export const maxDuration = 120;

const schema = z.object({
  /** selected: leaderIds / filter: 필터에 맞는 사용중 전체 */
  target: z.enum(["selected", "filter"]),
  leaderIds: z.array(z.string()).optional(),
  filter: z
    .enum(["all", "pending", "declined", "not_agreed", "agreed", "blocked"])
    .default("not_agreed"),
});

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return jsonError("권한이 없습니다.", 401);

  try {
    const body = schema.parse(await request.json());
    await connectDB();

    const [allActive, settings] = await Promise.all([
      FuneralLeader.find({ active: true }).lean(),
      getSiteSettings(),
    ]);

    let leaders = allActive;
    if (body.target === "selected") {
      const idSet = new Set(body.leaderIds ?? []);
      leaders = allActive.filter((l) => idSet.has(String(l._id)));
    } else {
      const filter = body.filter as SmsReceiveFilter;
      leaders = allActive.filter((l) =>
        matchesSmsReceiveFilter(
          {
            adConsent: l.adConsent as boolean | null,
            smsBlocked: l.smsBlocked,
          },
          filter
        )
      );
    }

    // 수신차단은 동의 요청도 보내지 않음
    leaders = leaders.filter((l) => !l.smsBlocked);

    if (!leaders.length) {
      return jsonError(
        body.target === "selected"
          ? "발송할 대상이 없습니다. (수신차단은 제외됩니다.)"
          : "선택한 조건에 해당하는 대상이 없습니다.",
        400
      );
    }

    const brand = {
      siteName: settings.siteName || "근로복지공단 인천병원 장례식장",
      phone: settings.phone || "032-500-0444",
    };

    const now = new Date();
    const prepared = leaders.map((leader) => {
      const token = newConsentToken();
      const text = buildConsentRequestMessage({
        siteName: brand.siteName,
        phone: brand.phone,
        token,
      });
      return {
        id: String(leader._id),
        phone: leader.phone,
        token,
        text,
      };
    });

    await FuneralLeader.bulkWrite(
      prepared.map((item) => ({
        updateOne: {
          filter: { _id: item.id },
          update: {
            $set: {
              consentToken: item.token,
              adConsentRequestedAt: now,
            },
          },
        },
      }))
    );

    // 광고 표기·푸터 반영 후 바이트로 SMS/LMS 결정
    const composedSample = composeAdvertisingMessage({
      kind: "MMS",
      text: prepared[0]!.text,
      subject: "광고 수신 동의 요청",
      brand,
    });
    const sampleKind = consentRequestKind(composedSample.text);
    const result = await sendPersonalizedPlainSms({
      messages: prepared.map((item) => ({
        to: item.phone,
        text: item.text,
        leaderId: item.id,
      })),
      sentBy: admin.username,
      kind: sampleKind,
      subject: sampleKind === "MMS" ? "광고 수신 동의 요청" : "",
      brand,
      messageMode: "advertising",
    });

    const failCount =
      result.failCount ?? Math.max(0, result.total - result.successCount);

    return Response.json({
      ok: failCount === 0 && result.status !== "failed",
      total: result.total,
      successCount: result.successCount,
      failCount,
      message:
        failCount === 0
          ? `동의 요청 문자 ${result.successCount}건을 발송했습니다.`
          : `발송 ${result.successCount}건, 실패 ${failCount}건.`,
      providerMessage: result.providerMessage,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return jsonError(error.issues[0]?.message || "입력값을 확인해 주세요.");
    }
    console.error(error);
    return jsonError(
      error instanceof Error ? error.message : "동의 요청 발송에 실패했습니다.",
      400
    );
  }
}
