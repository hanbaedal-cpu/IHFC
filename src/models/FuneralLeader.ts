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
  },
  { timestamps: true }
);

export const FuneralLeader =
  models.FuneralLeader || model("FuneralLeader", FuneralLeaderSchema);
