import { Schema, models, model, Types } from "mongoose";

/**
 * funein 상가별 매입매출(개인 정산) 요약.
 * cate_sum_1=장례식장, cate_sum_2=식당, cate_sum_3=매점
 */
const SettlementSchema = new Schema(
  {
    /** funein funeral id */
    funeinFuneralId: { type: String, required: true, trim: true },
    serialNo: { type: String, default: "", trim: true },
    deceasedName: { type: String, required: true, trim: true },
    /** funein 호실 짧은 이름 (101호, 무빈소1 …) */
    roomShort: { type: String, required: true, trim: true },
    /** 우리 ROOM_OPTIONS 표기 (가능하면) */
    roomName: { type: String, required: true, trim: true },
    farewellAt: { type: Date, required: true },
    /** YYYY-MM (발인 기준, 월별 조회용) */
    yearMonth: { type: String, required: true, trim: true },
    hallAmount: { type: Number, default: 0 },
    restaurantAmount: { type: Number, default: 0 },
    storeAmount: { type: Number, default: 0 },
    subtotal: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    totalAmount: { type: Number, default: 0 },
    cardAmount: { type: Number, default: 0 },
    cashAmount: { type: Number, default: 0 },
    roomId: { type: Types.ObjectId, ref: "Room", default: null },
    source: {
      type: String,
      enum: ["funein", "manual"],
      default: "funein",
    },
  },
  { timestamps: true }
);

SettlementSchema.index({ funeinFuneralId: 1 }, { unique: true });
/** 고인+호실+발인월 조회·중복 점검용 */
SettlementSchema.index({ deceasedName: 1, roomShort: 1, farewellAt: 1 });
SettlementSchema.index({ farewellAt: 1 });
SettlementSchema.index({ yearMonth: 1, roomName: 1 });
SettlementSchema.index({ roomShort: 1, farewellAt: 1 });
SettlementSchema.index({ deceasedName: 1 });

export const Settlement =
  models.Settlement || model("Settlement", SettlementSchema);
