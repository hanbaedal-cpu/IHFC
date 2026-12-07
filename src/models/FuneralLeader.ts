import { Schema, models, model } from "mongoose";

/** 상조팀장 — 문자(SMS/MMS) 발송 대상 */
const FuneralLeaderSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    /** 숫자만 저장 (예: 01012345678) */
    phone: { type: String, required: true, trim: true, unique: true },
    company: { type: String, default: "", trim: true },
    memo: { type: String, default: "" },
    /** 참고 — 이전 소속 등 (엑셀 등록 시 같은 번호의 이전 행 내용) */
    reference: { type: String, default: "" },
    /** 엑셀에 같은 번호가 2행 이상 있었던 경우 */
    duplicate: { type: Boolean, default: false },
    /** 같은 번호에 서로 다른 이름이 있었던 경우 */
    nameConflict: { type: Boolean, default: false },
    /** 이름이 'ㅇㅇㅇ' 등 비어 있어 확인이 필요한 경우 */
    nameMissing: { type: Boolean, default: false },
    active: { type: Boolean, default: true },
    /**
     * 광고성 문자 수신 동의
     * - 없음/null: 미확인(응답 없음)
     * - true: 동의
     * - false: 거부
     */
    adConsent: { type: Boolean, required: false },
    adConsentAt: { type: Date, required: false },
    /** link | manual 등 */
    adConsentSource: { type: String, default: "", trim: true },
    /** 동의 요청 문자 최근 발송 시각 */
    adConsentRequestedAt: { type: Date, required: false },
    /** 공개 동의 페이지용 토큰 */
    consentToken: { type: String, required: false, sparse: true, unique: true },
    /** 솔라피 080 수신거부·차단 여부 */
    smsBlocked: { type: Boolean, default: false },
    smsBlockedAt: { type: Date, required: false },
    /** solapi_denial | solapi_block | solapi_spam 등 */
    smsBlockedSource: { type: String, default: "", trim: true },
    /** 솔라피 차단 목록과 마지막 동기화 시각 */
    smsBlockedSyncedAt: { type: Date, required: false },
  },
  { timestamps: true }
);

export const FuneralLeader =
  models.FuneralLeader || model("FuneralLeader", FuneralLeaderSchema);
