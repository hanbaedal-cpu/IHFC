import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { SolapiMessageService } from "solapi";
import { connectDB } from "@/lib/mongodb";
import { SmsLog } from "@/models/SmsLog";
import { normalizePhone } from "@/lib/utils";
import {
  MMS_IMAGE_MAX_BYTES,
  MMS_SUBJECT_MAX_BYTES,
  isJpegBytes,
  maxBytesFor,
  messageByteLength,
  type SmsKind,
} from "@/lib/sms-bytes";
import {
  assertAdSendAllowed,
  composeAdvertisingMessage,
  type AdBrandInfo,
} from "@/lib/sms-ad";

export type SmsImage = { buffer: Buffer; fileName: string };

export type SmsSendInput = {
  to: string[];
  text: string;
  sentBy: string;
  /** SMS: 90바이트 / MMS: 2,000바이트 + JPG(200KB) 첨부 */
  kind?: SmsKind;
  /** MMS 제목 (선택, 40바이트) */
  subject?: string;
  /** MMS 첨부 이미지 (JPG, 200KB 이하) */
  image?: SmsImage | null;
  consultationIds?: string[];
  leaderIds?: string[];
  /** 광고 표기용 업체명·연락처 */
  brand?: Partial<AdBrandInfo> | null;
  /**
   * advertising(기본): (광고) 표기·야간 차단
   * plain: 동의 요청 등 — 본문 그대로, 야간 차단 없음
   */
  messageMode?: "advertising" | "plain";
  /** 테스트 등에서 야간 차단 생략 (기본 false) */
  allowQuietHours?: boolean;
};

/** 입력 검증 — 위반 시 사용자에게 보여줄 메시지로 throw */
export function validateSmsInput(input: {
  kind: SmsKind;
  text: string;
  subject?: string;
  image?: SmsImage | null;
}) {
  const { kind, text, subject = "", image } = input;
  if (!text.trim()) throw new Error("메시지 내용을 입력해 주세요.");

  const bytes = messageByteLength(text);
  const max = maxBytesFor(kind);
  if (bytes > max) {
    throw new Error(
      `${kind} 내용은 ${max}바이트 이하여야 합니다. (현재 ${bytes}바이트)`
    );
  }

  if (kind === "SMS") {
    if (image) throw new Error("SMS에는 이미지를 첨부할 수 없습니다. MMS를 선택해 주세요.");
    return;
  }

  if (subject && messageByteLength(subject) > MMS_SUBJECT_MAX_BYTES) {
    throw new Error(`MMS 제목은 ${MMS_SUBJECT_MAX_BYTES}바이트 이하여야 합니다.`);
  }
  if (image) {
    if (image.buffer.length === 0) throw new Error("빈 이미지 파일입니다.");
    if (image.buffer.length > MMS_IMAGE_MAX_BYTES) {
      throw new Error("MMS 이미지는 200KB 이하여야 합니다.");
    }
    if (!isJpegBytes(image.buffer)) {
      throw new Error("MMS 이미지는 JPG 파일만 첨부할 수 있습니다.");
    }
  }
}

async function uploadMmsImage(service: SolapiMessageService, image: SmsImage) {
  const dir = path.join(tmpdir(), "ihfc-mms");
  await mkdir(dir, { recursive: true });
  const file = path.join(dir, `${randomUUID()}.jpg`);
  await writeFile(file, image.buffer);
  try {
    const res = await service.uploadFile(file, "MMS", image.fileName);
    return res.fileId;
  } finally {
    await unlink(file).catch(() => undefined);
  }
}

export async function sendSms({
  to,
  text,
  sentBy,
  kind = "SMS",
  subject = "",
  image = null,
  consultationIds = [],
  leaderIds = [],
  brand = null,
  messageMode = "advertising",
  allowQuietHours = false,
}: SmsSendInput) {
  const uniqueRecipients = Array.from(
    new Set(to.map(normalizePhone).filter((p) => p.length >= 10))
  );

  if (!uniqueRecipients.length) {
    throw new Error("유효한 수신번호가 없습니다.");
  }

  const plain = messageMode === "plain";
  if (!plain && !allowQuietHours) assertAdSendAllowed();

  const composed = plain
    ? { text: text.trim(), subject: (subject || "").trim() }
    : composeAdvertisingMessage({ kind, text, subject, brand });
  validateSmsInput({
    kind,
    text: composed.text,
    subject: composed.subject,
    image,
  });

  const apiKey = process.env.SOLAPI_API_KEY;
  const apiSecret = process.env.SOLAPI_API_SECRET;
  const sender = process.env.SOLAPI_SENDER || "0325000444";
  const mockMode = !apiKey || !apiSecret;

  let status: "sent" | "failed" | "mocked" = "mocked";
  let providerMessage = "모의 발송(SOLAPI 키 미설정)";
  let successCount = 0;
  let sendError: unknown = null;

  if (!mockMode) {
    try {
      const service = new SolapiMessageService(apiKey!, apiSecret!);
      const imageId =
        kind === "MMS" && image ? await uploadMmsImage(service, image) : undefined;
      // 이미지가 없는 MMS는 LMS(장문)로 발송
      const type = kind === "SMS" ? "SMS" : imageId ? "MMS" : "LMS";

      const res = await service.send(
        uniqueRecipients.map((phone) => ({
          to: phone,
          from: sender,
          text: composed.text,
          type,
          ...(type !== "SMS" && composed.subject
            ? { subject: composed.subject }
            : {}),
          ...(imageId ? { imageId } : {}),
        }))
      );
      const failed = res.failedMessageList?.length ?? 0;
      successCount = Math.max(0, uniqueRecipients.length - failed);
      status = successCount === 0 ? "failed" : "sent";
      providerMessage =
        failed > 0
          ? `Solapi 발송 접수 ${successCount}건 / 실패 ${failed}건`
          : `Solapi ${type} 발송 완료`;
    } catch (error) {
      status = "failed";
      providerMessage = error instanceof Error ? error.message : "발송 실패";
      sendError = error;
    }
  } else {
    successCount = uniqueRecipients.length;
  }

  await connectDB();
  const log = await SmsLog.create({
    recipients: uniqueRecipients,
    text: composed.text,
    sentBy,
    consultationIds,
    leaderIds,
    kind,
    subject: composed.subject,
    hasImage: !!image,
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

/** 수신자마다 본문이 다른 문자(동의 요청 링크 등) */
export async function sendPersonalizedPlainSms(input: {
  messages: { to: string; text: string; leaderId?: string }[];
  sentBy: string;
  kind?: SmsKind;
  subject?: string;
  brand?: Partial<AdBrandInfo> | null;
  /** advertising(기본): (광고) 표기·야간 차단 / plain: 본문 그대로 */
  messageMode?: "advertising" | "plain";
  allowQuietHours?: boolean;
}) {
  const kind = input.kind ?? "MMS";
  const plain = (input.messageMode ?? "advertising") === "plain";
  if (!plain && !input.allowQuietHours) assertAdSendAllowed();

  const sender = process.env.SOLAPI_SENDER || "0325000444";
  const apiKey = process.env.SOLAPI_API_KEY;
  const apiSecret = process.env.SOLAPI_API_SECRET;
  const mockMode = !apiKey || !apiSecret;

  const prepared = input.messages
    .map((m) => {
      const composed = plain
        ? { text: m.text.trim(), subject: (input.subject || "").trim() }
        : composeAdvertisingMessage({
            kind,
            text: m.text,
            subject: input.subject,
            brand: input.brand,
          });
      return {
        to: normalizePhone(m.to),
        text: composed.text,
        subject: composed.subject,
        leaderId: m.leaderId,
      };
    })
    .filter((m) => m.to.length >= 10 && m.text);

  if (!prepared.length) {
    throw new Error("유효한 수신번호가 없습니다.");
  }

  for (const m of prepared) {
    validateSmsInput({ kind, text: m.text, subject: m.subject, image: null });
  }

  const sharedSubject = prepared[0]?.subject || "";

  let status: "sent" | "failed" | "mocked" = "mocked";
  let providerMessage = "모의 발송(SOLAPI 키 미설정)";
  let successCount = 0;
  let sendError: unknown = null;

  if (!mockMode) {
    try {
      const service = new SolapiMessageService(apiKey!, apiSecret!);
      const type = kind === "SMS" ? "SMS" : "LMS";
      const res = await service.send(
        prepared.map((m) => ({
          to: m.to,
          from: sender,
          text: m.text,
          type,
          ...(type !== "SMS" && m.subject ? { subject: m.subject } : {}),
        }))
      );
      const failed = res.failedMessageList?.length ?? 0;
      successCount = Math.max(0, prepared.length - failed);
      status = successCount === 0 ? "failed" : "sent";
      providerMessage =
        failed > 0
          ? `Solapi 발송 접수 ${successCount}건 / 실패 ${failed}건`
          : `Solapi ${type} 발송 완료`;
    } catch (error) {
      status = "failed";
      providerMessage = error instanceof Error ? error.message : "발송 실패";
      sendError = error;
    }
  } else {
    successCount = prepared.length;
  }

  await connectDB();
  const log = await SmsLog.create({
    recipients: prepared.map((m) => m.to),
    text: prepared[0]?.text || "",
    sentBy: input.sentBy,
    leaderIds: prepared.map((m) => m.leaderId).filter(Boolean),
    kind,
    subject: sharedSubject,
    hasImage: false,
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
    total: prepared.length,
    failCount: Math.max(0, prepared.length - successCount),
    logId: String(log._id),
    providerMessage,
  };
}
