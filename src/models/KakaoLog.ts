import { Schema, models, model, Types } from "mongoose";

const KakaoLogSchema = new Schema(
  {
    recipients: [{ type: String, required: true }],
    text: { type: String, default: "" },
    sentBy: { type: String, required: true },
    leaderIds: [{ type: Types.ObjectId, ref: "FuneralLeader" }],
    /** CTA: 친구톡, ATA: 알림톡 */
    kind: { type: String, enum: ["CTA", "ATA"], default: "CTA" },
    pfId: { type: String, default: "" },
    templateId: { type: String, default: "" },
    adFlag: { type: Boolean, default: false },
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

export const KakaoLog = models.KakaoLog || model("KakaoLog", KakaoLogSchema);
