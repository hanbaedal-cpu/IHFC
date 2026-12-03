/**
 * CMS에서 선택 가능한 한글 폰트 목록.
 *
 * 아래 폰트들은 대부분 PC에 설치된 레거시 한글 폰트(HY/휴먼 등)라
 * 웹폰트 파일이 아닙니다. 방문자 PC에 해당 폰트가 없으면
 * 카테고리별 폴백(Noto Sans KR / Noto Serif KR)으로 표시됩니다.
 * 중국어(zh)는 이 선택과 연동하지 않고 현행 Noto Serif SC만,
 * 영어(en)는 Times New Roman만 사용합니다 (globals.css).
 */
export type FontOption = {
  id: string;
  /** CMS 모달에 표시되는 이름 */
  label: string;
  /** CSS font-family 스택 (한글명 + 영문 패밀리명 + 폴백) */
  stack: string;
};

const SANS_FALLBACK = `"Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
const SERIF_FALLBACK = `"Noto Serif KR", "Apple SD Gothic Neo", serif`;

export const FONT_OPTIONS: FontOption[] = [
  {
    id: "noto-sans",
    label: "고딕 (기본)",
    stack: `var(--font-body), ${SANS_FALLBACK}`,
  },
  {
    id: "noto-serif",
    label: "명조 (기본)",
    stack: `var(--font-display), ${SERIF_FALLBACK}`,
  },
  {
    id: "malgun",
    label: "맑은고딕",
    stack: `"Malgun Gothic", "맑은고딕", ${SANS_FALLBACK}`,
  },
  {
    id: "graphic",
    label: "그래픽",
    stack: `"HYGraphic", "HY그래픽", "HY신그래픽M", ${SANS_FALLBACK}`,
  },
  {
    id: "jung-gothic",
    label: "중고딕",
    stack: `"HYGothic-Medium", "HY중고딕", ${SANS_FALLBACK}`,
  },
  {
    id: "gyeon-gothic",
    label: "견고딕",
    stack: `"HYGothic-Extra", "HY견고딕", ${SANS_FALLBACK}`,
  },
  {
    id: "headline",
    label: "헤드라인",
    stack: `"HYHeadLine", "HY헤드라인M", ${SANS_FALLBACK}`,
  },
  {
    id: "human-headline",
    label: "휴먼둥근헤드라인",
    stack: `"Headline R", "휴먼둥근헤드라인", ${SANS_FALLBACK}`,
  },
  {
    id: "human-old",
    label: "휴먼옛체",
    stack: `"Yet R", "휴먼옛체", ${SERIF_FALLBACK}`,
  },
  {
    id: "myeongjo",
    label: "명조",
    stack: `"HYMyeongJo", "HY명조", "명조", "Batang", "바탕", ${SERIF_FALLBACK}`,
  },
  {
    id: "shin-myeongjo",
    label: "신명조",
    stack: `"HYSinMyeongJo-Medium", "HY신명조", ${SERIF_FALLBACK}`,
  },
  {
    id: "gyeon-myeongjo",
    label: "견명조",
    stack: `"HYMyeongJo-Extra", "HY견명조", ${SERIF_FALLBACK}`,
  },
];

export const FONT_FAMILY_IDS = FONT_OPTIONS.map((o) => o.id);

export function fontOptionOf(id: string | undefined): FontOption {
  return (
    FONT_OPTIONS.find((o) => o.id === id) ??
    FONT_OPTIONS[0]
  );
}

export function fontFamilyStack(id: string | undefined): string {
  return fontOptionOf(id).stack;
}

export function fontFamilyLabel(id: string | undefined): string {
  if (id === "noto-serif") return "명조";
  if (!id || id === "noto-sans") return "고딕";
  return fontOptionOf(id).label;
}