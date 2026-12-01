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

export const HOME_CMS_SLOTS: CmsSlotDef[] = [
  { id: "heroImage", label: "히어로 배경 이미지", kind: "image", field: "heroImageUrl" },
  { id: "notice", label: "상단 안내", kind: "text", field: "notice", multiline: true },
  { id: "heroEyebrow", label: "서브문구", kind: "text", field: "heroEyebrow" },
  { id: "heroTitle", label: "제목", kind: "text", field: "heroTitle", multiline: true },
  {
    id: "heroSubtitle",
    label: "설명",
    kind: "text",
    field: "heroSubtitle",
    multiline: true,
  },
  { id: "heroCopy", label: "히어로 텍스트 블록", kind: "style", styleKey: "heroCopy" },
  { id: "phone", label: "전화번호", kind: "text", field: "phone" },
  { id: "aboutTitle", label: "소개 제목", kind: "text", field: "aboutTitle" },
  { id: "aboutBody", label: "소개 본문", kind: "text", field: "aboutBody", multiline: true },
  { id: "siteName", label: "사이트명", kind: "text", field: "siteName" },
  { id: "address", label: "주소", kind: "text", field: "address", multiline: true },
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