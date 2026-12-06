import { Schema, models, model } from "mongoose";

const SiteSettingsSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, default: "main" },
    siteName: { type: String, default: "근로복지공단 인천병원 장례식장" },
    phone: { type: String, default: "032-500-0444" },
    hospitalPhone: { type: String, default: "032-500-0114" },
    address: {
      type: String,
      default: "인천광역시 부평구 무네미로 446 근로복지공단 인천병원 (구산동 47-3)",
    },
    heroEyebrow: { type: String, default: "마지막 순간까지 정성을 다합니다" },
    heroTitle: {
      type: String,
      default: "깊은 슬픔 곁에\n따뜻한 위로가 되겠습니다",
    },
    heroSubtitle: {
      type: String,
      default:
        "유가족의 마음을 먼저 헤아리며, 장례의 모든 절차를 품격 있고 정성스럽게 함께하겠습니다.",
    },
    consultLabel: { type: String, default: "24H CONSULTATION" },
    consultTitle: { type: String, default: "빠른 상담 신청" },
    consultLead: {
      type: String,
      default: "남겨주신 연락처로 전문 장례지도사가 안내해 드립니다.",
    },
    consultName: { type: String, default: "이름" },
    consultPhone: { type: String, default: "연락처 010-0000-0000" },
    consultSubmit: { type: String, default: "상담 신청하기" },
    heroMaskColor: { type: String, default: "#f3f5f3" },
    heroMaskOpacity: { type: Number, default: 95 },
    heroMaskEnd: { type: Number, default: 78 },
    notice: {
      type: String,
      default: "근로복지공단 인천병원 장례식장은 24시간 상담 및 고인 이송을 지원합니다.",
    },
    aboutImageUrl: { type: String, default: "" },
    locationMapUrl: { type: String, default: "" },
    // 오시는길 문구 (비어 있으면 공개 페이지가 사전 값을 사용)
    locLabel: { type: String, default: "" },
    locTitle: { type: String, default: "" },
    locLead: { type: String, default: "" },
    locAddressLabel: { type: String, default: "" },
    locAddressLine1: { type: String, default: "" },
    locAddressLine2: { type: String, default: "" },
    locZip: { type: String, default: "" },
    locHallPhone: { type: String, default: "" },
    locHospitalPhone: { type: String, default: "" },
    locCallLabel: { type: String, default: "" },
    locCopyLabel: { type: String, default: "" },
    locOpenMapLabel: { type: String, default: "" },
    locNote: { type: String, default: "" },
    locInquiry: { type: String, default: "" },
    locConsultLabel: { type: String, default: "" },
    locSubwayTitle: { type: String, default: "" },
    locSubwayL1: { type: String, default: "" },
    locSubwayL2: { type: String, default: "" },
    locBusTitle: { type: String, default: "" },
    locBusL1: { type: String, default: "" },
    locBusL2: { type: String, default: "" },
    locBusL3: { type: String, default: "" },
    locCarTitle: { type: String, default: "" },
    locCarL1: { type: String, default: "" },
    locCarL2: { type: String, default: "" },
    locParkingTitle: { type: String, default: "" },
    locParkingL1: { type: String, default: "" },
    locParkingL2: { type: String, default: "" },
    aboutTitle: {
      type: String,
      default: "공공의료기관의 신뢰로 정직하고 투명하게 모십니다",
    },
    aboutBody: {
      type: String,
      default:
        "근로복지공단 인천병원 장례식장은 합리적인 요금과 투명한 운영을 원칙으로 합니다. 유가족께서 오직 고인을 추모하는 일에만 마음을 쓰실 수 있도록 모든 절차를 세심하게 돕겠습니다.",
    },
    facebookUrl: { type: String, default: "" },
    instagramUrl: { type: String, default: "" },
    youtubeUrl: { type: String, default: "" },
    naverBlogUrl: { type: String, default: "" },
    heroImageUrl: { type: String, default: "" },
    fontFamily: {
      type: String,
      default: "noto-sans",
    },
    fontSize: {
      type: String,
      enum: ["sm", "md", "lg", "xl"],
      default: "md",
    },
    textColor: { type: String, default: "" },
    backgroundColor: { type: String, default: "" },
    emphasis: { type: Boolean, default: false },
    fontSizePercent: { type: Number, default: 100 },
    slotStyles: { type: Schema.Types.Mixed, default: {} },
    translations: {
      type: {
        en: { type: Schema.Types.Mixed, default: {} },
        zh: { type: Schema.Types.Mixed, default: {} },
      },
      default: () => ({ en: {}, zh: {} }),
    },
  },
  { timestamps: true }
);

export const SiteSettings =
  models.SiteSettings || model("SiteSettings", SiteSettingsSchema);

export async function getSiteSettings() {
  const existing = await SiteSettings.findOne({ key: "main" });
  if (existing) return existing;
  return SiteSettings.create({ key: "main" });
}
