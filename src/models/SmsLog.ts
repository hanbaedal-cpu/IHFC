import { Schema, models, model, Types } from "mongoose";

const SmsLogSchema = new Schema(
  {
    recipients: [{ type: String, required: true }],
    text: { type: String, required: true },
    sentBy: { type: String, required: true },
    consultationIds: [{ type: Types.ObjectId, ref: "Consultation" }],
    leaderIds: [{ type: Types.ObjectId, ref: "FuneralLeader" }],
    /** SMS | MMS (이미지 없는 MMS는 LMS로 발송) */
    kind: { type: String, enum: ["SMS", "MMS"], default: "SMS" },
    subject: { type: String, default: "" },
    hasImage: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ["sent", "failed", "mocked"],
      default: "mocked",
    },
    providerMessage: { type: String, default: "" },
    successCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const SmsLog = models.SmsLog || model("SmsLog", SmsLogSchema);
