export type CmsSlotKind = "image" | "text" | "style";

export type CmsSlotDef = {
  id: string;
  label: string;
  kind: CmsSlotKind;
  /** settings / pages 필드명 */
  field?: string;
  multiline?: boolean;
  styleKey?: string;
};

/** 메인홈 CMS: 히어로 + 장례식장안내 영역 편집 (시설·이용안내·오시는길은 전용 패널) */
export const HOME_CMS_SLOTS: CmsSlotDef[] = [
  { id: "heroImage", label: "배경 이미지", kind: "image", field: "heroImageUrl" },
  { id: "heroMask", label: "히어로 그라데이션", kind: "style", styleKey: "heroMask" },
  { id: "aboutImage", label: "장례식장안내 사진", kind: "image", field: "aboutImageUrl" },
  { id: "aboutTitle", label: "장례식장안내 제목", kind: "text", field: "aboutTitle", multiline: true },
  { id: "aboutBody", label: "장례식장안내 본문", kind: "text", field: "aboutBody", multiline: true },
  { id: "heroEyebrow", label: "서브문구", kind: "text", field: "heroEyebrow" },
  { id: "heroTitle", label: "제목", kind: "text", field: "heroTitle", multiline: true },
  {
    id: "heroSubtitle",
    label: "설명",
    kind: "text",
    field: "heroSubtitle",
    multiline: true,
  },
  { id: "phone", label: "상담 전화", kind: "text", field: "phone" },
  { id: "consultLabel", label: "상담 라벨", kind: "text", field: "consultLabel" },
  { id: "consultTitle", label: "상담 제목", kind: "text", field: "consultTitle", multiline: true },
  {
    id: "consultLead",
    label: "상담 설명",
    kind: "text",
    field: "consultLead",
    multiline: true,
  },
  { id: "consultName", label: "이름 입력 안내", kind: "text", field: "consultName" },
  { id: "consultPhone", label: "연락처 입력 안내", kind: "text", field: "consultPhone" },
  { id: "consultSubmit", label: "상담 신청 버튼", kind: "text", field: "consultSubmit" },
  { id: "consultCard", label: "상담 카드 배경·스타일", kind: "style", styleKey: "consultCard" },
  { id: "heroCopy", label: "텍스트 스타일", kind: "style", styleKey: "heroCopy" },
];

export const PAGE_CMS_SLOTS: CmsSlotDef[] = [
  { id: "pageImage", label: "대표 이미지", kind: "image", field: "imageUrl" },
  { id: "title", label: "제목", kind: "text", field: "title", multiline: true },
  // subtitle은 공개 페이지에서 렌더링되지 않아 슬롯에서 제외 (WYSIWYG 일치)
  { id: "body", label: "본문", kind: "text", field: "body", multiline: true },
  { id: "textBlock", label: "본문 영역 스타일", kind: "style", styleKey: "textBlock" },
];

/** 시설·이용·빈소·오시는길은 히어로 이미지 슬롯 없음 (장례식장안내만 이미지) */
export function pageCmsSlotsFor(pageKey: string): CmsSlotDef[] {
  if (pageKey === "about") return PAGE_CMS_SLOTS;
  return PAGE_CMS_SLOTS.filter((slot) => slot.id !== "pageImage");
}

export function slotPath(pageKey: string, slotId: string) {
  return `${pageKey}.${slotId}`;
}