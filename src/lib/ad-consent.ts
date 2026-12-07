import { randomBytes } from "node:crypto";
import { messageByteLength } from "@/lib/sms-bytes";

export type AdConsentStatus = "pending" | "agreed" | "declined";

/** 화면 표시용 — 수신차단이 최우선 */
export type SmsReceiveStatus = AdConsentStatus | "blocked";

export type SmsReceiveFilter =
  | "all"
  | "pending"
  | "declined"
  | "not_agreed"
  | "agreed"
  | "blocked";

/** @deprecated SmsReceiveFilter 사용 */
export type AdConsentFilter = SmsReceiveFilter;

export function newConsentToken() {
  return randomBytes(18).toString("base64url");
}

export function siteOrigin() {
  return (process.env.NEXT_PUBLIC_SITE_URL || "https://ichfuneral.com").replace(
    /\/$/,
    ""
  );
}

export function consentPageUrl(token: string) {
  return `${siteOrigin()}/consent/${encodeURIComponent(token)}`;
}

export function adConsentStatus(
  adConsent: boolean | null | undefined
): AdConsentStatus {
  if (adConsent === true) return "agreed";
  if (adConsent === false) return "declined";
  return "pending";
}

export function smsReceiveStatus(input: {
  adConsent?: boolean | null;
  smsBlocked?: boolean | null;
}): SmsReceiveStatus {
  if (input.smsBlocked) return "blocked";
  return adConsentStatus(input.adConsent);
}

export function smsReceiveStatusLabel(status: SmsReceiveStatus) {
  if (status === "agreed") return "동의";
  if (status === "declined") return "거부";
  if (status === "blocked") return "수신차단";
  return "미확인";
}

export function adConsentStatusLabel(status: AdConsentStatus) {
  return smsReceiveStatusLabel(status);
}

/** 목록·발송 대상 필터 */
export function matchesSmsReceiveFilter(
  input: { adConsent?: boolean | null; smsBlocked?: boolean | null },
  filter: SmsReceiveFilter
) {
  const blocked = !!input.smsBlocked;
  const status = adConsentStatus(input.adConsent);

  if (filter === "all") return true;
  if (filter === "blocked") return blocked;
  // 동의/미확인/거부는 수신차단이 아닌 경우만 (차단은 전용 탭)
  if (blocked) return false;
  if (filter === "agreed") return status === "agreed";
  if (filter === "declined") return status === "declined";
  if (filter === "pending") return status === "pending";
  // not_agreed: 미확인 + 거부 (재발송, 차단 제외)
  return status !== "agreed";
}

/** @deprecated matchesSmsReceiveFilter 사용 */
export function matchesAdConsentFilter(
  adConsent: boolean | null | undefined,
  filter: SmsReceiveFilter,
  smsBlocked?: boolean | null
) {
  return matchesSmsReceiveFilter({ adConsent, smsBlocked }, filter);
}

export function buildConsentRequestMessage(input: {
  siteName: string;
  phone: string;
  token: string;
}) {
  const siteName = input.siteName.trim() || "근로복지공단 인천병원 장례식장";
  const phone = input.phone.trim() || "032-500-0444";
  const url = consentPageUrl(input.token);
  return (
    `[${siteName}]\n` +
    `광고성 문자 수신 동의를 요청드립니다.\n` +
    `아래 링크에서 동의 또는 거부를 선택해 주세요.\n` +
    `${url}\n` +
    `문의 ${phone}`
  );
}

/** 짧은 문자면 SMS, 길면 LMS(MMS 타입·이미지 없음) */
export function consentRequestKind(text: string): "SMS" | "MMS" {
  return messageByteLength(text) <= 90 ? "SMS" : "MMS";
}
