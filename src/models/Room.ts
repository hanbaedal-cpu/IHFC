import { Schema, models, model } from "mongoose";

const RoomSchema = new Schema(
  {
    // 내부용(레거시). 빈소명과 동일하게 저장하며 화면에서는 입력하지 않는다.
    roomCode: { type: String, default: "", trim: true },
    roomName: { type: String, required: true, trim: true },
    deceasedName: { type: String, required: true, trim: true },
    hostName: { type: String, required: true, trim: true },
    burialPlace: { type: String, default: "" },
    /** 고인 영정 사진 URL (공개 빈소현황) */
    deceasedPhotoUrl: { type: String, default: "", trim: true },
    /** 유가족 안내 문구 (줄바꿈, "관계 이름" 형식) */
    familyText: { type: String, default: "" },
    startAt: { type: Date, required: true },
    endAt: { type: Date, required: true },
    farewellAt: { type: Date },
    status: {
      type: String,
      enum: ["reserved", "preparing", "active", "closed"],
      default: "preparing",
    },
    publicNote: { type: String, default: "" },
    /** 등록 출처: manual=관리자 입력, funein=공개 뷰어 동기화 */
    source: {
      type: String,
      enum: ["manual", "funein"],
      default: "manual",
    },
    /** funein 동기화 키 (빈소|고인명|입관일). 수동 등록은 비움 */
    funeinKey: { type: String, trim: true, sparse: true },
    guestUsername: { type: String, required: true, unique: true },
    guestPasswordHash: { type: String, required: true },
    guestPasswordPlain: { type: String, required: true },
    allowPublicMemorial: { type: Boolean, default: true },
  },
  { timestamps: true }
);

RoomSchema.index({ startAt: 1, endAt: 1 });
RoomSchema.index({ status: 1 });
RoomSchema.index({ roomName: 1, startAt: 1 });
RoomSchema.index({ funeinKey: 1 }, { unique: true, sparse: true });

export const Room = models.Room || model("Room", RoomSchema);
