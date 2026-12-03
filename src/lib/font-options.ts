/**
 * CMS에서 선택 가능한 폰트 목록 (Google Fonts 웹폰트).
 *
 * 원래 요청한 레거시 폰트(맑은고딕·HY그래픽·견고딕 등)는 윈도우
 * 기본 설치 폰트가 아니라 방문자마다 다르게 보입니다. 그래서 모든
 * 방문자가 동일하게 보도록 Google Fonts 웹폰트로 교체했습니다.
 * ID는 기존 저장값과 호환되도록 유지합니다.
 *
 * 중국어(zh)는 이 선택과 연동하지 않고 현행 Noto Serif SC만,
 * 영어(en)는 Times New Roman만 사용합니다 (globals.css).
 */
export type FontOption = {
  id: string;
  /** CMS 모달에 표시되는 이름 (요청 폰트명 · 실제 웹폰트) */
  label: string;
  /** CSS font-family 스택 */
  stack: string;
};

const SANS_FALLBACK = `"Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
const SERIF_FALLBACK = `"Noto Serif KR", "Apple SD Gothic Neo", serif`;

export const FONT_OPTIONS: FontOption[] = [
  {
    id: "noto-sans",
    label: "고딕 · Noto Sans KR",
    stack: `var(--font-body), ${SANS_FALLBACK}`,
  },
  {
    id: "noto-serif",
    label: "명조 · Noto Serif KR",
    stack: `var(--font-display), ${SERIF_FALLBACK}`,
  },
  {
    id: "malgun",
    label: "맑은고딕 · Noto Sans KR",
    stack: `var(--font-body), ${SANS_FALLBACK}`,
  },
  {
    id: "graphic",
    label: "그래픽 · Gugi",
    stack: `var(--font-gugi), "Gugi", ${SANS_FALLBACK}`,
  },
  {
    id: "jung-gothic",
    label: "중고딕 · Nanum Gothic",
    stack: `var(--font-nanum-gothic), "Nanum Gothic", ${SANS_FALLBACK}`,
  },
  {
    id: "gyeon-gothic",
    label: "견고딕 · Black Han Sans",
    stack: `var(--font-black-han), "Black Han Sans", ${SANS_FALLBACK}`,
  },
  {
    id: "headline",
    label: "헤드라인 · Do Hyeon",
    stack: `var(--font-do-hyeon), "Do Hyeon", ${SANS_FALLBACK}`,
  },
  {
    id: "human-headline",
    label: "휴먼둥근헤드라인 · Jua",
    stack: `var(--font-jua), "Jua", ${SANS_FALLBACK}`,
  },
  {
    id: "human-old",
    label: "휴먼옛체 · Gowun Batang",
    stack: `var(--font-gowun-batang), "Gowun Batang", ${SERIF_FALLBACK}`,
  },
  {
    id: "myeongjo",
    label: "명조 · Noto Serif KR",
    stack: `var(--font-display), ${SERIF_FALLBACK}`,
  },
  {
    id: "shin-myeongjo",
    label: "신명조 · Nanum Myeongjo",
    stack: `var(--font-nanum-myeongjo), "Nanum Myeongjo", ${SERIF_FALLBACK}`,
  },
  {
    id: "gyeon-myeongjo",
    label: "견명조 · Song Myung",
    stack: `var(--font-song-myung), "Song Myung", ${SERIF_FALLBACK}`,
  },
];

export const FONT_FAMILY_IDS = FONT_OPTIONS.map((o) => o.id);

export function fontOptionOf(id: string | undefined): FontOption {
  return FONT_OPTIONS.find((o) => o.id === id) ?? FONT_OPTIONS[0];
}

export function fontFamilyStack(id: string | undefined): string {
  return fontOptionOf(id).stack;
}

export function fontFamilyLabel(id: string | undefined): string {
  if (id === "noto-serif") return "명조";
  if (!id || id === "noto-sans") return "고딕";
  return fontOptionOf(id).label;
}