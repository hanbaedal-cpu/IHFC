import { KST_TZ } from "@/lib/time";
import {
  MMS_SUBJECT_MAX_BYTES,
  messageByteLength,
  maxBytesFor,
  type SmsKind,
} from "@/lib/sms-bytes";

/** 광고성 정보 필수 표기 — 예: (광고)[업체명] */
export const AD_MARK = "(광고)";
/** 솔라피 공용 무료 수신거부 */
export const AD_OPT_OUT_NUMBER = "080-500-4233";
export const AD_OPT_OUT_LINE = `무료수신거부 ${AD_OPT_OUT_NUMBER}`;

const DEFAULT_SITE_NAME = "근로복지공단 인천병원 장례식장";
const DEFAULT_PHONE = "032-500-0444";

export type AdBrandInfo = {
  siteName: string;
  phone: string;
};

export function normalizeAdBrand(info?: Partial<AdBrandInfo> | null): AdBrandInfo {
  return {
    siteName: (info?.siteName || DEFAULT_SITE_NAME).trim() || DEFAULT_SITE_NAME,
    phone: (info?.phone || DEFAULT_PHONE).trim() || DEFAULT_PHONE,
  };
}

/** (광고)[업체명] 접두 */
export function adPrefix(brand: AdBrandInfo) {
  const { siteName } = normalizeAdBrand(brand);
  return `${AD_MARK}[${siteName}]`;
}

/** 맨 앞 (광고)… / (광고)[…] 제거 (중복 삽입 방지) */
export function stripLeadingAdMark(text: string) {
  return text
    .replace(/^\s*\[Web발신\]\s*/iu, "")
    .replace(/^\s*\(광고\)\s*(?:\[[^\]]*\])?\s*/u, "");
}

/**
 * 맨 앞에 (광고)[업체명] 부여
 * 참고 형식: (광고)[전북특별자치도]올 한 해…
 */
export function withLeadingAdMark(text: string, brand: AdBrandInfo) {
  const body = stripLeadingAdMark(text.trimStart());
  const prefix = adPrefix(brand);
  if (!body) return prefix;
  return body.startsWith("\n") ? `${prefix}${body}` : `${prefix}${body}`;
}

export function buildAdFooter(brand: AdBrandInfo) {
  const { siteName, phone } = normalizeAdBrand(brand);
  return `${siteName}\n${phone}\n${AD_OPT_OUT_LINE}`;
}

export function ensureAdFooter(text: string, brand: AdBrandInfo) {
  const trimmed = text.trimEnd();
  if (
    trimmed.includes("무료수신거부") &&
    trimmed.includes(AD_OPT_OUT_NUMBER)
  ) {
    return trimmed;
  }
  return `${trimmed}\n${buildAdFooter(brand)}`;
}

/**
 * 발송·미리보기용 최종 문구 (첨부 수신 예시 형식).
 * - SMS: 본문 맨 앞 (광고)[업체명] + 하단 업체명·연락처·수신거부
 * - LMS/MMS: 제목 맨 앞 (광고) (40바이트 한도 확보), 본문 맨 앞 (광고)[업체명] + 하단 푸터
 * - [Web발신] 은 통신사/단말이 붙이는 표기라 서버에서 넣지 않음
 */
export function composeAdvertisingMessage(input: {
  kind: SmsKind;
  text: string;
  subject?: string;
  brand?: Partial<AdBrandInfo> | null;
}) {
  const brand = normalizeAdBrand(input.brand);
  let subject = (input.subject || "").trim();
  let text = (input.text || "").trim();

  if (input.kind === "MMS") {
    const cleanSubject = stripLeadingAdMark(subject);
    subject = cleanSubject ? `${AD_MARK}${cleanSubject}` : AD_MARK;
  } else {
    subject = "";
  }

  text = withLeadingAdMark(text, brand);
  text = ensureAdFooter(text, brand);

  return { text, subject, brand };
}

/** KST 기준 광고 야간 제한: 21:00 ~ 다음날 08:00 */
export function isAdQuietHours(now: Date = new Date()) {
  const hour = Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: KST_TZ,
      hour: "numeric",
      hourCycle: "h23",
    }).format(now)
  );
  return hour >= 21 || hour < 8;
}

export function assertAdSendAllowed(now: Date = new Date()) {
  if (isAdQuietHours(now)) {
    throw new Error(
      "광고성 문자는 오후 9시~다음날 오전 8시(수신 시각 기준)에 발송할 수 없습니다. 주간 시간에 다시 시도해 주세요."
    );
  }
}

export function advertisingByteInfo(input: {
  kind: SmsKind;
  text: string;
  subject?: string;
  brand?: Partial<AdBrandInfo> | null;
}) {
  const composed = composeAdvertisingMessage(input);
  const textBytes = messageByteLength(composed.text);
  const subjectBytes = messageByteLength(composed.subject);
  const maxText = maxBytesFor(input.kind);
  return {
    ...composed,
    textBytes,
    subjectBytes,
    maxText,
    textOver: textBytes > maxText,
    subjectOver: input.kind === "MMS" && subjectBytes > MMS_SUBJECT_MAX_BYTES,
  };
}
