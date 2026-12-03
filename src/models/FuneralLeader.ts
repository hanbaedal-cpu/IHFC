import { Schema, models, model } from "mongoose";

/** 상조팀장 — 문자(SMS/MMS) 발송 대상 */
const FuneralLeaderSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    /** 숫자만 저장 (예: 01012345678) */
    phone: { type: String, required: true, trim: true, unique: true },
    company: { type: String, default: "", trim: true },
    memo: { type: String, default: "" },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const FuneralLeader =
  models.FuneralLeader || model("FuneralLeader", FuneralLeaderSchema);
