import { Schema, models, model } from "mongoose";

const VisitLogSchema = new Schema(
  {
    path: { type: String, required: true },
    visitorType: {
      type: String,
      enum: ["guest", "admin"],
      default: "guest",
    },
    /** 역할 구분 (guest | admin | staff | basic | ceo | supervisor) */
    visitorRole: { type: String, default: "" },
    username: { type: String, default: "" },
    userAgent: { type: String, default: "" },
    /** 방문자 식별 쿠키 값 (UV 집계용) */
    visitorId: { type: String, default: "", index: true },
  },
  { timestamps: true }
);

VisitLogSchema.index({ createdAt: -1 });
VisitLogSchema.index({ visitorType: 1, createdAt: -1 });

export const VisitLog = models.VisitLog || model("VisitLog", VisitLogSchema);
