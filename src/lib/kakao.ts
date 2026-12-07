import { SolapiMessageService } from "solapi";
import { connectDB } from "@/lib/mongodb";
import { KakaoLog } from "@/models/KakaoLog";
import { normalizePhone } from "@/lib/utils";
import { assertAdSendAllowed } from "@/lib/sms-ad";

export type KakaoKind = "CTA" | "ATA";

function solapiClient() {
  const apiKey = process.env.SOLAPI_API_KEY;
  const apiSecret = process.env.SOLAPI_API_SECRET;
  if (!apiKey || !apiSecret) return null;
  return new SolapiMessageService(apiKey, apiSecret);
}

export function resolveKakaoPfId(override?: string | null) {
  return (
    (override || "").trim() ||
    (process.env.SOLAPI_KAKAO_PF_ID || "").trim() ||
    ""
  );
}

/** 연동된 카카오 채널 목록 */
export async function listKakaoChannels() {
  const service = solapiClient();
  if (!service) {
    return { mockMode: true as const, channels: [] as Array<{
      channelId: string;
      searchId: string;
      phoneNumber?: string;
    }> };
  }
  const res = await service.getKakaoChannels({ limit: 50, isMine: true });
  return {
    mockMode: false as const,
    channels: (res.channelList || []).map((c) => ({
      channelId: c.channelId,
      searchId: c.searchId,
      phoneNumber: c.phoneNumber,
    })),
  };
}

/** 승인된 알림톡 템플릿 목록 */
export async function listKakaoAlimtalkTemplates(channelId?: string) {
  const service = solapiClient();
  if (!service) {
    return { mockMode: true as const, templates: [] as Array<{
      templateId: string;
      name: string;
      status?: string;
      content?: string;
    }> };
  }
  const res = await service.getKakaoAlimtalkTemplates({
    limit: 50,
    status: "APPROVED",
    ...(channelId ? { channelId } : {}),
  });
  const list = res.templateList || [];
  return {
    mockMode: false as const,
    templates: list
      .map((t) => ({
        templateId: String(t.templateId || ""),
        name: String(t.name || t.templateId || ""),
        status: t.status ? String(t.status) : undefined,
        content: t.content ? String(t.content) : undefined,
      }))
      .filter((t) => t.templateId),
  };
}

export type KakaoSendInput = {
  to: string[];
  kind: KakaoKind;
  text?: string;
  pfId?: string;
  templateId?: string;
  /** 알림톡 변수. key는 "#{이름}" 또는 "이름" */
  variables?: Record<string, string>;
  /** 친구톡 광고 여부 (기본 true) */
  adFlag?: boolean;
  /** 실패 시 문자 대체발송 비활성 */
  disableSms?: boolean;
  sentBy: string;
  leaderIds?: string[];
  /** 광고 친구톡 야간 차단 생략 */
  allowQuietHours?: boolean;
};

export async function sendKakaoMessage(input: KakaoSendInput) {
  const uniqueRecipients = Array.from(
    new Set(input.to.map(normalizePhone).filter((p) => p.length >= 10))
  );
  if (!uniqueRecipients.length) {
    throw new Error("유효한 수신번호가 없습니다.");
  }

  const pfId = resolveKakaoPfId(input.pfId);
  if (!pfId) {
    throw new Error(
      "카카오 채널 pfId(channelId)가 없습니다. 환경변수 SOLAPI_KAKAO_PF_ID를 설정하거나 화면에서 채널을 선택해 주세요."
    );
  }

  const kind = input.kind;
  const adFlag = input.adFlag ?? kind === "CTA";
  const text = (input.text || "").trim();
  const templateId = (input.templateId || "").trim();

  if (kind === "CTA") {
    if (!text) throw new Error("친구톡 메시지 내용을 입력해 주세요.");
    if (text.length > 1000) {
      throw new Error("친구톡 본문은 1,000자 이하여야 합니다.");
    }
    if (adFlag && !input.allowQuietHours) assertAdSendAllowed();
  } else {
    if (!templateId) {
      throw new Error("알림톡 템플릿 ID를 입력해 주세요.");
    }
  }

  const variables: Record<string, string> = {};
  for (const [k, v] of Object.entries(input.variables || {})) {
    const key = k.trim();
    if (!key) continue;
    const normalized = key.startsWith("#{") ? key : `#{${key}}`;
    variables[normalized] = String(v ?? "");
  }

  const sender = process.env.SOLAPI_SENDER || "0325000444";
  const service = solapiClient();
  const mockMode = !service;

  let status: "sent" | "failed" | "mocked" = "mocked";
  let providerMessage = "모의 발송(SOLAPI 키 미설정)";
  let successCount = 0;
  let sendError: unknown = null;

  if (!mockMode && service) {
    try {
      const res = await service.send(
        uniqueRecipients.map((phone) => ({
          to: phone,
          from: sender,
          ...(kind === "CTA" ? { text, type: "CTA" as const } : { type: "ATA" as const }),
          kakaoOptions: {
            pfId,
            ...(kind === "ATA"
              ? { templateId, variables }
              : { adFlag, disableSms: !!input.disableSms }),
            ...(kind === "CTA" && input.disableSms
              ? { disableSms: true }
              : {}),
          },
        }))
      );
      const failed = res.failedMessageList?.length ?? 0;
      successCount = Math.max(0, uniqueRecipients.length - failed);
      status = successCount === 0 ? "failed" : "sent";
      providerMessage =
        failed > 0
          ? `Solapi 카카오 접수 ${successCount}건 / 실패 ${failed}건`
          : `Solapi ${kind === "CTA" ? "친구톡" : "알림톡"} 발송 완료`;
    } catch (error) {
      status = "failed";
      providerMessage = error instanceof Error ? error.message : "발송 실패";
      sendError = error;
    }
  } else {
    successCount = uniqueRecipients.length;
  }

  await connectDB();
  const log = await KakaoLog.create({
    recipients: uniqueRecipients,
    text:
      kind === "CTA"
        ? text
        : `알림톡 템플릿 ${templateId}${
            Object.keys(variables).length
              ? ` · ${JSON.stringify(variables)}`
              : ""
          }`,
    sentBy: input.sentBy,
    leaderIds: input.leaderIds || [],
    kind,
    pfId,
    templateId: kind === "ATA" ? templateId : "",
    adFlag: kind === "CTA" ? adFlag : false,
    status,
    providerMessage,
    successCount,
  });

  if (sendError) {
    throw sendError instanceof Error ? sendError : new Error(providerMessage);
  }

  return {
    mockMode,
    status,
    successCount,
    total: uniqueRecipients.length,
    logId: String(log._id),
    providerMessage,
  };
}
