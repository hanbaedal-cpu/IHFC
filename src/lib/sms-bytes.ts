/** 문자 발송 규격 (서버·클라이언트 공용) */

/** SMS 본문 최대 바이트 (한글 45자 / 영문 90자) */
export const SMS_MAX_BYTES = 90;
/** MMS 본문 최대 바이트 (한글 1,000자 / 영문 2,000자) */
export const MMS_MAX_BYTES = 2000;
/** MMS 제목 최대 바이트 */
export const MMS_SUBJECT_MAX_BYTES = 40;
/** MMS 첨부 이미지 최대 크기 (JPG 200KB) */
export const MMS_IMAGE_MAX_BYTES = 200 * 1024;

export type SmsKind = "SMS" | "MMS";

/**
 * 통신사 기준 바이트 수: 한글 등 전각 문자는 2바이트, 영문·숫자·기호는 1바이트.
 * (줄바꿈은 1바이트로 계산)
 */
export function messageByteLength(text: string): number {
  const normalized = text.replace(/\r\n/g, "\n");
  let bytes = 0;
  for (const ch of normalized) {
    const code = ch.codePointAt(0) ?? 0;
    if (code <= 0x7f) bytes += 1;
    else if (code > 0xffff) bytes += 4; // 이모지 등
    else bytes += 2;
  }
  return bytes;
}

export function maxBytesFor(kind: SmsKind): number {
  return kind === "SMS" ? SMS_MAX_BYTES : MMS_MAX_BYTES;
}

/** JPEG 파일 시그니처(FF D8 FF) 검사 */
export function isJpegBytes(bytes: Uint8Array): boolean {
  return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}
