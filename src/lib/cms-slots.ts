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

/** 메인홈 CMS: 히어로 영역만 편집 */
export const HOME_CMS_SLOTS: CmsSlotDef[] = [
  { id: "heroImage", label: "배경 이미지", kind: "image", field: "heroImageUrl" },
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
  { id: "heroCopy", label: "텍스트 스타일", kind: "style", styleKey: "heroCopy" },
];

export const PAGE_CMS_SLOTS: CmsSlotDef[] = [
  { id: "pageImage", label: "배경·대표 이미지", kind: "image", field: "imageUrl" },
  { id: "title", label: "제목", kind: "text", field: "title" },
  { id: "subtitle", label: "부제", kind: "text", field: "subtitle" },
  { id: "body", label: "본문", kind: "text", field: "body", multiline: true },
  { id: "textBlock", label: "본문 영역 스타일", kind: "style", styleKey: "textBlock" },
];

export function slotPath(pageKey: string, slotId: string) {
  return `${pageKey}.${slotId}`;
}