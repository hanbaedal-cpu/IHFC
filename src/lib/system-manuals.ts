export type ManualTone = "sage" | "sky" | "sand" | "rose" | "lilac" | "mint" | "ink";

export type ManualSection = {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
  /** 좌측 화면 이미지 (없으면 문서 기본/순환 이미지 사용) */
  imageSrc?: string;
  imageCaption?: string;
  tone?: ManualTone;
};

export type SystemManualDoc = {
  slug: string;
  title: string;
  lead: string;
  imageSrc: string;
  pdfFile: string;
  category: "manual" | "tech";
  /** 섹션별 좌측 화면 후보 (순환) */
  sectionImages?: string[];
  accent?: ManualTone;
  sections: ManualSection[];
};

const TONES: ManualTone[] = [
  "sage",
  "sky",
  "sand",
  "rose",
  "lilac",
  "mint",
  "ink",
];

export function resolveSectionVisual(
  doc: SystemManualDoc,
  section: ManualSection,
  index: number
) {
  const pool = doc.sectionImages?.length
    ? doc.sectionImages
    : [doc.imageSrc];
  return {
    imageSrc: section.imageSrc || pool[index % pool.length] || doc.imageSrc,
    imageCaption: section.imageCaption || section.heading,
    tone: section.tone || TONES[index % TONES.length],
  };
}

/**
 * 시스템관리 사용설명서·테크니컬 문서 원문
 * - 화면: /admin/system/...
 * - PDF: /manual/pdf/... (scripts/generate-system-manuals.ts)
 */
export const SYSTEM_MANUAL_DOCS: SystemManualDoc[] = [
  {
    slug: "homepage",
    title: "홈페이지 사용설명서",
    lead:
      "방문객·유가족이 보는 공개 사이트(ichfuneral.com)의 화면 구성과 이용 방법을 상세히 안내합니다.",
    imageSrc: "/manual/shots/home.png",
    pdfFile: "homepage-manual.pdf",
    category: "manual",
    accent: "sage",
    sectionImages: [
      "/manual/shots/home.png",
      "/manual/shots/facilities.png",
      "/manual/shots/status.png",
      "/manual/shots/guide.png",
      "/manual/shots/home.png",
      "/manual/shots/status.png",
      "/manual/shots/facilities.png",
      "/manual/shots/guide.png",
      "/manual/shots/home.png",
    ],
    sections: [
      {
        heading: "1. 문서 목적과 대상",
        paragraphs: [
          "본 문서는 공개 홈페이지를 처음 이용하는 방문객, 유가족, 그리고 현장 안내 담당자가 「어떤 메뉴에서 무엇을 확인할 수 있는지」를 빠르게 파악하도록 작성되었습니다.",
          "관리자용 편집·로그인 화면은 「홈페이지관리 / 업무관리 / 경영관리 / 시스템관리」 설명서를 참고하세요.",
        ],
      },
      {
        heading: "2. 사이트 개요",
        paragraphs: [
          "근로복지공단 인천병원 장례식장 공식 웹사이트입니다. PC·태블릿·스마트폰 브라우저에서 이용할 수 있습니다.",
          "상단에는 공지 띠와 내비게이션이 고정되어, 스크롤해도 메뉴·전화·언어 전환에 바로 접근할 수 있습니다.",
        ],
        bullets: [
          "주요 목적: 장례식장 소개, 시설 안내, 이용 절차, 실시간 빈소현황, 오시는 길, 24시간 상담 접수",
          "다국어: 한국어 · 영어 · 중국어 (우측 상단 언어 전환)",
          "긴급 연락: 「24시간 상담」 버튼(전화 연결). 관리 계정(basic)으로 로그인한 상태에서는 이 버튼이 숨겨질 수 있습니다.",
        ],
      },
      {
        heading: "3. 상단 메뉴 (공개)",
        bullets: [
          "장례식장 안내(/about): 식장 소개, 운영 안내, 주요 이미지",
          "시설안내(/facilities): 빈소·입관실·안치실·샤워실·휴게실·조리실 등 카드형 안내",
          "이용안내(/guide): 임종~발인 단계별 절차",
          "빈소현황(/status): 현재 안내 중인 빈소·고인·발인 정보",
          "오시는 길(/location): 주소, 전화, 지도",
          "사이트맵(/sitemap): 전체 메뉴 구조 (로그인 역할에 따라 관리 메뉴도 표시)",
        ],
      },
      {
        heading: "4. 홈(메인) 화면 구성",
        paragraphs: [
          "히어로 영역에는 브랜드·핵심 안내 문구·빈소현황 바로가기·상담 포인트가 배치됩니다.",
          "이어서 빠른 상담 신청, 장례식장 소개, 시설 미리보기, 이용안내, 빈소현황 요약, 오시는 길·푸터로 이어집니다.",
        ],
        bullets: [
          "히어로 CTA: 빈소 현황 확인",
          "포인트 문구 예: 24시간 연중무휴, 고인 이송 지원, 전문 장례지도사 상담",
          "하단 SNS·주소·전화는 사이트 설정값을 따릅니다.",
        ],
      },
      {
        heading: "5. 빠른 상담 신청",
        paragraphs: [
          "이름과 연락처를 입력하고, 개인정보 수집·이용에 동의한 뒤 「상담 신청하기」를 누르면 접수가 완료됩니다.",
          "접수 데이터는 관리자 「업무관리 → 상담 신청 리스트」에서 확인·처리합니다. 화면 안내에 따라 성공/실패 메시지가 표시됩니다.",
        ],
        bullets: [
          "필수: 이름, 연락처, 개인정보 동의",
          "선택: 메모(입력란이 있는 경우)",
          "긴급 시: 「24시간 상담」 전화로 직접 연락을 권장합니다.",
        ],
      },
      {
        heading: "6. 빈소현황 보는 법",
        paragraphs: [
          "빈소명, 고인명, 고인사진, 발인일시 등을 표(또는 모바일 요약 표)로 확인합니다. 「상세」를 누르면 유가족·장지·입관 등 추가 정보가 모달로 열립니다.",
        ],
        bullets: [
          "PC: 넓은 표 + 상세 모달",
          "모바일: 빈소/고인명 · 사진 · 발인 · 상세 위주의 컴팩트 표",
          "안내는 수시로 갱신되므로, 방문·조문 전에는 전화로 재확인하세요.",
          "표시 순서는 운영 정책(예: 101→102→201→202→무빈소→가족장)을 따릅니다.",
        ],
      },
      {
        heading: "7. 시설안내 사진",
        paragraphs: [
          "각 시설 카드의 사진·면적·설명을 확인할 수 있습니다.",
        ],
        bullets: [
          "PC: 사진 클릭 시 확대(기준 가로 900px × 세로 600px, 창이 작으면 비율 유지 축소). 「닫기」·배경 클릭·Esc로 닫기",
          "모바일: 확대 기능 없음(카드 목록만 표시)",
          "카드에 보이는 구도는 목록과 확대가 같은 방식(상단 기준 cover)으로 맞춰져 있습니다.",
        ],
      },
      {
        heading: "8. 이용안내 · 오시는 길",
        paragraphs: [
          "이용안내는 단계(사전 상담, 임종 후 이동, 빈소 이용, 발인 등)별로 체크리스트형 안내를 제공합니다. 하단에 24시간 상담 전화 안내가 있습니다.",
          "오시는 길은 주소·전화·지도(임베드)를 제공합니다. 내비 앱은 지도 화면의 안내에 따라 이용하세요.",
        ],
      },
      {
        heading: "9. 언어 · 접근성 · 주의사항",
        bullets: [
          "언어 전환 후 URL/쿠키에 로케일이 반영될 수 있습니다. 관리 화면은 한국어 UI가 기준입니다.",
          "팝업이 등록된 경우 「오늘 하루 보지 않기」·닫기를 사용할 수 있습니다.",
          "빈소·요금·일정 등 확정 안내는 전화 상담이 우선입니다. 웹 정보는 참고용으로 봐 주세요.",
        ],
      },
    ],
  },
  {
    slug: "site-manage",
    title: "홈페이지관리 사용설명서",
    lead:
      "메인홈 → 장례식장안내 → 시설안내 → 이용안내 → 빈소현황 → 오시는길 순으로 CMS·슬롯 편집을 안내합니다.",
    imageSrc: "/manual/shots/cms-home.png",
    pdfFile: "site-manage-manual.pdf",
    category: "manual",
    accent: "sky",
    sectionImages: [
      "/manual/shots/cms-home.png",
      "/manual/shots/cms-slot-edit.png",
      "/manual/shots/cms-home.png",
      "/manual/shots/home.png",
      "/manual/shots/facilities.png",
      "/manual/shots/guide.png",
      "/manual/shots/status.png",
      "/manual/shots/guide.png",
      "/manual/shots/gallery.png",
      "/manual/shots/cms-slot-edit.png",
    ],
    sections: [
      {
        heading: "1. 대상 권한 · 진입",
        imageSrc: "/manual/shots/cms-home.png",
        imageCaption: "홈페이지관리 · 메인홈 CMS",
        paragraphs: [
          "홈페이지관리는 admin · staff · ceo · basic · supervisor 역할에서 사용할 수 있습니다.",
          "로그인 후 상단 「홈페이지관리」에서 아래 순서로 편집합니다. 주소 예: /admin/cms?slug=home",
        ],
        bullets: [
          "메인홈 → 장례식장안내 → 시설안내 → 이용안내 → 빈소현황 → 오시는길",
          "부가: SNS 관리, 팝업 관리 (이미지 저장소는 업무관리 「갤러리」)",
        ],
      },
      {
        heading: "2. 슬롯 편집 패널 (공통 · 상세)",
        imageSrc: "/manual/shots/cms-slot-edit.png",
        imageCaption: "슬롯 편집 실제 화면",
        paragraphs: [
          "미리보기에서 문구·이미지 영역을 클릭하면 우측(또는 하단)에 「슬롯 편집」 패널이 열립니다. 패널 상단에 경로(예: home.aboutBody)가 표시되어 어떤 슬롯인지 확인할 수 있습니다.",
        ],
        bullets: [
          "편집 슬롯: 드롭다운으로 같은 페이지의 다른 슬롯으로 전환 (제목·본문·이미지·스타일 등)",
          "내용: 텍스트 입력. Enter로 줄바꿈. 이미지 슬롯은 갤러리에서 선택",
          "글자 폰트: 고딕 등 사이트에 등록된 글꼴 선택",
          "강조: 「보통」 / 「강조(굵게)」 전환",
          "글자 크기: − / + 로 비율(%) 조절 (예: 100%)",
          "글자 색: 색상 막대·정밀 선택, 「기본」으로 테마 기본색",
          "배경색: 「기본」·「투명」·「초기화」로 배경 처리",
          "저장: 반드시 「저장」을 눌러야 공개 사이트에 반영. 미저장 시 미리보기만 바뀐 것처럼 보일 수 있음",
          "한국어 저장 후 영어·중국어 번역이 자동 반영되는 경우가 있음 → 저장 뒤 언어 전환으로 확인",
        ],
      },
      {
        heading: "3. 메인홈 (slug=home)",
        imageSrc: "/manual/shots/cms-home.png",
        imageCaption: "메인홈 CMS 미리보기",
        paragraphs: [
          "공개 첫 화면의 히어로·상담 카드·장례식장안내 미리보기 영역을 편집합니다. /admin/cms?slug=home",
        ],
        bullets: [
          "배경 이미지(heroImage): 히어로 배경 사진 — 갤러리에서 선택",
          "히어로 그라데이션(heroMask): 배경 위 어두운/컬러 마스크 스타일",
          "서브문구(heroEyebrow) · 제목(heroTitle) · 설명(heroSubtitle)",
          "상담 전화(phone), 상담 라벨·제목·설명, 이름/연락처 안내, 신청 버튼 문구",
          "상담 카드 배경·스타일(consultCard), 히어로 텍스트 스타일(heroCopy)",
          "장례식장안내 사진·제목·본문(aboutImage / aboutTitle / aboutBody) — 홈에 노출되는 소개 블록",
          "편집: 해당 문구/이미지를 클릭 → 슬롯 편집 → 저장",
        ],
      },
      {
        heading: "4. 장례식장안내 (slug=about)",
        imageSrc: "/manual/shots/home.png",
        imageCaption: "장례식장안내 페이지",
        paragraphs: [
          "독립 안내 페이지(/about)의 대표 이미지·제목·본문을 편집합니다. /admin/cms?slug=about",
        ],
        bullets: [
          "대표 이미지(pageImage): 상단/좌측 대표 사진",
          "제목(title) · 본문(body): 슬롯 편집에서 폰트·강조·크기·색·배경 조절",
          "본문 영역 스타일(textBlock): 본문 묶음 배경·여백 등",
          "저장 후 공개 /about 과 다국어 표시를 확인",
        ],
      },
      {
        heading: "5. 시설안내 (slug=facilities)",
        imageSrc: "/manual/shots/facilities.png",
        imageCaption: "시설안내 · 카드 편집",
        paragraphs: [
          "시설 카드(빈소·안치실·입관실 등)를 편집합니다. 카드 클릭 시 「시설 카드 편집」이 열리고, 페이지 제목·본문도 슬롯으로 수정할 수 있습니다. /admin/cms?slug=facilities",
        ],
        bullets: [
          "페이지 제목·본문: 슬롯 편집(공통 패널)로 문구·스타일 저장",
          "카드 이미지: 갤러리에서 선택 (먼저 갤러리 업로드 권장)",
          "구분(면적)·이름·설명 입력",
          "표시 순서: ▲/▼ 또는 「카드 표시 순서」 — 저장 후 공개 /facilities 반영",
          "카드 추가(+) · 삭제(최소 1장 유지될 수 있음)",
          "이름은 필수. 저장 실패 시 검증 메시지 확인",
        ],
      },
      {
        heading: "6. 이용안내 (slug=guide)",
        imageSrc: "/manual/shots/guide.png",
        imageCaption: "이용안내 · 단계 편집",
        paragraphs: [
          "임종~발인 단계 카드를 편집합니다. 단계 카드 클릭으로 제목·메타·세부 항목·순서를 바꿉니다. /admin/cms?slug=guide",
        ],
        bullets: [
          "페이지 제목·본문 슬롯 편집 가능",
          "단계 카드: 제목·기간(메타)·체크리스트 항목 수정",
          "순서 변경·단계 추가/삭제 후 반드시 저장",
          "공개 /guide 하단 상담 안내와 문구가 어긋나지 않는지 확인",
        ],
      },
      {
        heading: "7. 빈소현황 (slug=status)",
        imageSrc: "/manual/shots/status.png",
        imageCaption: "빈소현황 페이지",
        paragraphs: [
          "공개 빈소현황(/status)의 안내 문구·스타일을 편집합니다. 실제 빈소·고인·발인 데이터는 경영관리·동기화 쪽이며, CMS는 설명 문구 위주입니다. /admin/cms?slug=status",
        ],
        bullets: [
          "제목·본문 슬롯으로 안내 문장 수정",
          "표에 보이는 빈소 목록 자체는 CMS 슬롯이 아님",
          "저장 후 공개 /status 문구와 실제 표 데이터가 혼동되지 않게 안내",
        ],
      },
      {
        heading: "8. 오시는길 (slug=location)",
        imageSrc: "/manual/shots/cms-home.png",
        imageCaption: "오시는길 · CMS 편집",
        paragraphs: [
          "주소·전화·교통 안내 문구와 관련 슬롯을 편집합니다. /admin/cms?slug=location",
        ],
        bullets: [
          "제목·본문 슬롯으로 오시는 길 설명 수정",
          "지도·주소·전화는 사이트 설정·페이지 필드와 연동될 수 있음 → 저장 후 공개 /location 확인",
          "내비 안내 문구가 바뀌면 현장 안내와 일치하는지 점검",
        ],
      },
      {
        heading: "9. 부가 설정 (SNS · 팝업 · 갤러리)",
        imageSrc: "/manual/shots/gallery.png",
        imageCaption: "갤러리 · 이미지 저장소",
        bullets: [
          "갤러리(업무관리): CMS·시설·팝업이 쓰는 이미지 등록. 5MB 초과 시 자동 축소",
          "팝업: 공개 진입 시 배너/공지",
          "SNS: 페이스북·인스타·유튜브·네이버 블로그 링크",
          "슬롯의 이미지 선택은 갤러리에 먼저 올린 뒤 연결하는 흐름을 권장",
        ],
      },
      {
        heading: "10. 운영 팁 · 주의",
        imageSrc: "/manual/shots/cms-slot-edit.png",
        imageCaption: "저장 전 확인",
        bullets: [
          "슬롯을 바꾼 뒤 반드시 「저장」",
          "시크릿 창·로그아웃 상태로 공개 페이지 재확인",
          "시설 사진은 목록·확대 구도가 같도록 상단이 중요한 컷 권장",
          "번역·대용량 저장은 한가한 시간에 일괄 처리 권장",
          "「기본값으로 초기화」는 시드/코드 기준으로 되돌리므로 실행 전 확인",
        ],
      },
    ],
  },
  {
    slug: "work-manage",
    title: "업무관리 사용설명서",
    lead:
      "상담 접수, 상조팀장 등록·문자, 갤러리 등 일상 운영 업무 화면을 실제 화면과 함께 안내합니다.",
    imageSrc: "/manual/shots/consultations.png",
    pdfFile: "work-manage-manual.pdf",
    category: "manual",
    accent: "rose",
    sectionImages: [
      "/manual/shots/consultations.png",
      "/manual/shots/consultations.png",
      "/manual/shots/leaders.png",
      "/manual/shots/sms.png",
      "/manual/shots/gallery.png",
      "/manual/shots/consultations.png",
      "/manual/shots/gallery.png",
    ],
    sections: [
      {
        heading: "1. 문서 목적과 대상",
        imageSrc: "/manual/shots/consultations.png",
        imageCaption: "업무관리 · 상담 신청 리스트",
        paragraphs: [
          "본 문서는 현장·사무 담당자가 「업무관리」 메뉴에서 상담·상조팀장·갤러리를 처리하는 방법을 화면 기준으로 안내합니다.",
          "홈페이지 문구·시설 카드 편집은 「홈페이지관리 사용설명서」, 빈소·정산은 「경영관리 사용설명서」를 참고하세요.",
        ],
        bullets: [
          "대상 권한: admin · staff · ceo · basic · supervisor",
          "진입: 상단 「업무관리」 드롭다운",
        ],
      },
      {
        heading: "2. 메뉴 구성",
        imageSrc: "/manual/shots/consultations.png",
        imageCaption: "업무관리 메뉴 화면",
        bullets: [
          "상담 신청 리스트 (/admin/consultations)",
          "상조팀장 등록 (/admin/consultations/status)",
          "SMS, MMS 발송 (/admin/sms)",
          "갤러리 (/admin/gallery) — CMS·팝업 공용 이미지 저장소",
        ],
        paragraphs: [
          "수신 대상은 「상조팀장 등록」에 있는 사용 중 목록이며, 문자 화면에서 선택해 발송합니다.",
        ],
      },
      {
        heading: "3. 상담 신청 리스트",
        imageSrc: "/manual/shots/consultations.png",
        imageCaption: "상담 신청 리스트",
        paragraphs: [
          "공개 홈의 「빠른 상담 신청」으로 들어온 요청이 최신순으로 표시됩니다. 이름·연락처·상태·신청일시·처리 버튼을 한 화면에서 확인합니다.",
        ],
        bullets: [
          "상태: new(신규) → contacted(연락완료) → closed(종료)",
          "「연락완료」: 상태를 contacted로 변경",
          "「종료」: closed로 변경",
          "「삭제」: 확인 후 영구 삭제에 가깝게 처리되므로 신중히",
          "처리 후 목록 반영이 안 보이면 새로고침하세요.",
        ],
      },
      {
        heading: "4. 상조팀장 등록",
        imageSrc: "/manual/shots/leaders.png",
        imageCaption: "상조팀장 등록",
        paragraphs: [
          "상조팀장(장례 관련 담당)을 신규 등록·수정·삭제하고, 「엑셀등록」으로 일괄 반영할 수 있습니다.",
          "목록에서 이름·상조회사·연락처·참고로 검색하고, 「중복만 보기」로 중복 연락처를 점검할 수 있습니다.",
        ],
        bullets: [
          "「신규등록」: 이름·연락처 등 필수값 입력 후 저장",
          "「엑셀등록」: 양식·용량·중복을 확인한 뒤 가져오기",
          "수정·삭제는 행의 처리 버튼으로 진행",
        ],
      },
      {
        heading: "5. SMS, MMS 발송",
        imageSrc: "/manual/shots/sms.png",
        imageCaption: "SMS, MMS 발송",
        paragraphs: [
          "등록된 상조팀장을 선택해 SMS(90바이트) 또는 MMS(제목·본문·JPG 이미지)를 발송합니다. 솔라피 키가 없으면 모의 발송으로 이력만 남길 수 있습니다.",
        ],
        bullets: [
          "광고성 발송: 본문(및 LMS/MMS 제목) 맨 앞 (광고) 자동, 하단 업체명·연락처·무료수신거부 080-500-4233 자동",
          "야간(21:00~08:00, 수신 시각 기준) 광고 발송 차단",
          "「미리보기」로 최종 수신 문구 확인 후 발송",
          "SMS 90바이트는 광고 문구 포함 시 거의 불가 → LMS/MMS 권장",
          "MMS: PNG/WebP 등도 JPG로 자동 변환, 200KB 초과 시 약 199KB로 압축",
          "발송 이력은 SmsLog 등으로 남을 수 있음",
        ],
      },
      {
        heading: "6. 갤러리",
        imageSrc: "/manual/shots/gallery.png",
        imageCaption: "갤러리",
        paragraphs: [
          "CMS·시설 카드·팝업에서 쓰는 이미지를 MongoDB에 저장하는 공용 저장소입니다. 「사진 등록」으로 올리고 분류를 지정하면 홈페이지관리에서 선택할 수 있습니다.",
        ],
        bullets: [
          "분류 예: 시설, 빈소, 외관·전경, 편의시설 등",
          "업로드 → URL 자동 입력 → 제목·설명·순서·사용함 체크 후 등록",
          "5MB 초과 이미지는 자동으로 용량을 줄입니다",
          "「사용함」 해제 시 선택 목록에서 숨김(연결처에 따라 다름)",
          "카드에서 수정·다운로드·삭제 가능",
        ],
      },
      {
        heading: "7. 일일 업무 체크리스트 (권장)",
        imageSrc: "/manual/shots/consultations.png",
        imageCaption: "일일 점검 흐름",
        bullets: [
          "오전: 신규 상담(new) 확인 → 연락완료/종료 처리",
          "빈소·공지 변경 시: 홈페이지관리 공지·팝업 점검",
          "사진 교체: 갤러리 업로드 → CMS/시설 카드 연결 → 저장",
          "문자 발송 전: 수신자·문구·한도 재확인",
          "퇴근 전: 미처리 상담 잔여 건수 확인",
        ],
      },
    ],
  },
  {
    slug: "mgmt-manage",
    title: "경영관리 사용설명서",
    lead:
      "빈소 일정표·상주/빈소 현황·정산 조회 등 경영 데이터 화면을 실제 화면과 함께 안내합니다.",
    imageSrc: "/manual/shots/rooms.png",
    pdfFile: "mgmt-manage-manual.pdf",
    category: "manual",
    accent: "lilac",
    sectionImages: [
      "/manual/shots/rooms.png",
      "/manual/shots/rooms.png",
      "/manual/shots/rooms.png",
      "/manual/shots/room-status.png",
      "/manual/shots/settlements.png",
      "/manual/shots/rooms.png",
      "/manual/shots/settlements.png",
    ],
    sections: [
      {
        heading: "1. 문서 목적과 대상",
        imageSrc: "/manual/shots/rooms.png",
        imageCaption: "경영관리 · 빈소 일정표",
        paragraphs: [
          "본 문서는 경영·운영 담당자가 빈소 일정·상주 현황·정산을 조회·동기화하는 방법을 화면 기준으로 안내합니다.",
          "공개 빈소현황 문구와 상담·갤러리는 각각 「홈페이지 사용설명서」「업무관리 사용설명서」를 참고하세요.",
        ],
        bullets: [
          "대상 권한: ceo · basic · supervisor (admin/staff는 기본 미표시)",
          "진입: 상단 「경영관리」 드롭다운",
        ],
      },
      {
        heading: "2. 메뉴 구성",
        imageSrc: "/manual/shots/rooms.png",
        imageCaption: "경영관리 메뉴",
        bullets: [
          "빈소 일정표 (/admin/rooms)",
          "상주/빈소 현황 (/admin/room-status)",
          "정산 조회 (/admin/settlements)",
        ],
        paragraphs: [
          "방문 통계는 시스템관리로 이동했습니다. (/admin/system/visits) 구주소 /admin/visits 는 자동 이동합니다.",
        ],
      },
      {
        heading: "3. 빈소 일정표",
        imageSrc: "/manual/shots/rooms.png",
        imageCaption: "빈소 일정표",
        paragraphs: [
          "빈소 카드(진행중/비어 있음)와 월간 캘린더로 입실·입관·발인 일정을 한눈에 봅니다. 공개 빈소현황과 연동되는 데이터가 포함될 수 있으므로, 수정·동기화 전 대상 빈소와 일시를 확인하세요.",
        ],
        bullets: [
          "상단 카드: 빈소별 현재 상태·고인·주요 일시",
          "하단 캘린더: 빈소별 색 막대로 기간 표시, 필터 체크 가능",
          "FUNEIN 등 외부 동기화 시 실행 시각·중복 여부를 점검",
          "저장/동기화 실패 시 권한·네트워크·서버 로그 확인",
        ],
      },
      {
        heading: "4. 상주/빈소 현황",
        imageSrc: "/manual/shots/room-status.png",
        imageCaption: "상주/빈소 현황",
        paragraphs: [
          "조회 기간(대한민국 표준시)과 구분(전체·빈소·고인·상주)으로 일정을 필터링합니다. 페이지를 열면 funein 현황판의 입실·입관·발인을 맞춰 오고, 입실~발인이 고른 기간과 겹치는 일정이 바로 나옵니다.",
        ],
        bullets: [
          "조회 시작·끝 날짜, 「전체 기간」 버튼",
          "구분: 전체 / 빈소(선택) / 고인·상주 키워드",
          "현장 보고용으로 쓰되, 대외 안내는 공개 빈소현황·전화와 대조",
        ],
      },
      {
        heading: "5. 정산 조회",
        imageSrc: "/manual/shots/settlements.png",
        imageCaption: "정산 조회",
        paragraphs: [
          "funein 주문관리 개인 정산(장례식장·식당·매점)을 DB에 저장해 월별·빈소별·기간별로 조회합니다. 발인일 기준이며, 「funein 동기화」 시 같은 건은 중복 저장하지 않고 갱신합니다.",
        ],
        bullets: [
          "조회 방식 탭: 월별 · 빈소별 · 기간별",
          "필터: 월, 빈소, 시작·종료일, 고인명 등",
          "동기화 전후 메시지·오류 배너를 확인",
          "금액·할인 등 민감 정보는 화면 캡처 공유에 주의",
        ],
      },
      {
        heading: "6. 공개 빈소현황과의 관계",
        imageSrc: "/manual/shots/status.png",
        imageCaption: "공개 빈소현황 참고",
        paragraphs: [
          "경영관리 데이터 일부가 공개 /status 안내에 반영될 수 있습니다. 일정·고인명·발인 시각을 바꾼 뒤에는 공개 페이지를 시크릿 창 등으로 재확인해 주세요.",
        ],
        bullets: [
          "표시 순서 예: 101→102→201→202→무빈소→가족장",
          "확정 안내는 전화 상담이 우선, 웹은 참고용",
        ],
      },
      {
        heading: "7. 운영 주의사항",
        imageSrc: "/manual/shots/settlements.png",
        imageCaption: "운영 주의",
        bullets: [
          "경영 데이터 수정은 최소화하고, 변경 시 담당자·일시를 남겨 두세요.",
          "공개 사이트에 바로 노출되는 필드인지 구분해 편집하세요.",
          "권한 계정(비밀번호)은 공유를 최소화하고, 퇴직 시 비활성화하세요.",
          "정산·개인정보 화면은 캡처 공유 금지 정책을 권장합니다.",
        ],
      },
    ],
  },
  {
    slug: "architecture",
    title: "시스템 구조",
    lead:
      "IHFC 웹서비스의 계층·역할·주요 경로·데이터 흐름을 기술적으로 정리합니다.",
    imageSrc: "/manual/shots/cms-home.png",
    pdfFile: "architecture.pdf",
    category: "tech",
    accent: "ink",
    sectionImages: [
      "/manual/ui-tech.svg",
      "/manual/ui-tech.svg",
      "/manual/shots/home.png",
      "/manual/shots/cms-home.png",
      "/manual/shots/rooms.png",
      "/manual/ui-tech.svg",
    ],
    sections: [
      {
        heading: "1. 한눈에 보는 구조",
        paragraphs: [
          "클라이언트(브라우저) ↔ Next.js App Router(서버·API·미들웨어) ↔ MongoDB. 정적 자산·업로드 이미지는 일부 MongoDB(GalleryAsset)에 바이너리로 저장됩니다.",
        ],
        bullets: [
          "프레임워크: Next.js 16 (App Router) + React 19 + TypeScript",
          "스타일: 글로벌 CSS / public.css (공개 테마)",
          "인증: jose JWT + httpOnly 쿠키 ihfc_session",
          "DB: MongoDB + Mongoose",
          "런타임: Node 20.x (배포 예: Render)",
        ],
      },
      {
        heading: "2. 디렉터리 역할 (요약)",
        bullets: [
          "src/app: 페이지·API 라우트",
          "src/components: UI (home / admin / cms)",
          "src/lib: 인증·메뉴·i18n·동기화·유틸",
          "src/models: Mongoose 스키마",
          "src/middleware.ts: /admin 경로 가드",
          "public/: 정적 파일, 매뉴얼 PDF(/manual/pdf)",
        ],
      },
      {
        heading: "3. 공개 영역 vs 관리 영역",
        bullets: [
          "공개: /, /about, /facilities, /guide, /status, /location, /sitemap, 로케일 경로",
          "관리: /admin/* (로그인 필요). CMS는 /admin/cms?slug=...",
          "시스템관리: /admin/system/* (설명서·기술문서·방문통계)",
        ],
      },
      {
        heading: "4. 역할(Role) 매트릭스",
        bullets: [
          "admin / staff: 홈페이지관리 · 업무관리",
          "ceo / basic / supervisor: 홈페이지관리 · 업무관리 · 경영관리 · 시스템관리",
          "basic: 공개 헤더의 「24시간 상담」 CTA는 숨김 처리",
          "계정 시드: 로그인 시 ensureAdminSeed / ensureCeoSeed / ensureBasicSeed / ensureSupervisorSeed",
        ],
      },
      {
        heading: "5. 요청 흐름 예시",
        paragraphs: [
          "상담 신청: 공개 폼 → POST /api/consultations → consultations 컬렉션 → 관리자 리스트에서 PATCH/DELETE.",
          "시설 카드: CMS 저장 → PUT /api/facilities → StaticBundle(key=facilities) → 공개 getFacilitiesForLocale.",
          "갤러리 업로드: 브라우저(선택적 압축) → POST /api/gallery/upload → sharp 보정 → GalleryAsset → /api/gallery/media/[id].",
        ],
      },
      {
        heading: "6. i18n · 캐시",
        paragraphs: [
          "사전(dictionaries) + DB 번역 필드 + TranslationCache. 로케일은 쿠키/경로 헬퍼(getLocale)로 결정됩니다. CMS 저장 시 번역 API 호출로 지연이 발생할 수 있습니다.",
        ],
      },
    ],
  },
  {
    slug: "technical",
    title: "테크니컬 매뉴얼",
    lead:
      "설치·환경변수·인증·미들웨어·주요 API·운영 시 주의사항을 개발·운영자 기준으로 정리합니다.",
    imageSrc: "/manual/ui-tech.svg",
    pdfFile: "technical-manual.pdf",
    category: "tech",
    accent: "sky",
    sectionImages: [
      "/manual/ui-tech.svg",
      "/manual/shots/cms-home.png",
      "/manual/shots/consultations.png",
      "/manual/ui-tech.svg",
      "/manual/shots/rooms.png",
      "/manual/shots/facilities.png",
      "/manual/ui-tech.svg",
      "/manual/ui-tech.svg",
    ],
    sections: [
      {
        heading: "1. 로컬 실행",
        bullets: [
          "Node 20.x 권장",
          "npm install",
          ".env.local에 AUTH_SECRET, MONGODB_URI, ADMIN_PASSWORD 등 설정",
          "npm run seed (선택) → npm run dev",
          "프로덕션: npm run build && npm start",
        ],
      },
      {
        heading: "2. 환경 변수 (핵심)",
        bullets: [
          "AUTH_SECRET: JWT 서명 (필수)",
          "MONGODB_URI: MongoDB 연결 문자열",
          "ADMIN_USERNAME / ADMIN_PASSWORD",
          "CEO_USERNAME / CEO_PASSWORD (기본 ceo / mygroup 패턴 가능)",
          "BASIC_USERNAME / BASIC_PASSWORD (기본 basic / haesoo.4949!)",
          "SUPERVISOR_USERNAME / SUPERVISOR_PASSWORD",
          "SMS·외부 동기화 관련 키(사용 시): Solapi 등",
        ],
        paragraphs: [
          "비밀번호 시드는 로그인 시 환경값으로 해시가 갱신될 수 있습니다. 운영에서 비밀번호를 바꾸려면 환경변수와 시드 로직을 함께 관리하세요.",
        ],
      },
      {
        heading: "3. 인증 · 세션",
        bullets: [
          "POST /api/auth/login → authenticateAdmin → setSessionCookie",
          "쿠키: ihfc_session, httpOnly, SameSite=lax, 7일",
          "GET /api/auth/me → 헤더 메뉴 노출 판단",
          "POST /api/auth/logout → 쿠키 삭제",
          "requireAdmin / requireCeo: API 권한 체크",
        ],
      },
      {
        heading: "4. 미들웨어 규칙",
        paragraphs: [
          "src/middleware.ts는 /admin/* (login 제외)에 세션을 요구합니다.",
        ],
        bullets: [
          "경영 경로: /admin/rooms, /admin/room-status, /admin/settlements → canAccessMgmt",
          "시스템 경로: /admin/system/* → canAccessSystem",
          "admin/staff가 경영·시스템 URL로 직접 접근하면 CMS 홈으로 리다이렉트",
          "/admin/visits → /admin/system/visits 리다이렉트",
        ],
      },
      {
        heading: "5. 주요 API 그룹",
        bullets: [
          "/api/pages, /api/facilities, /api/guide-steps, /api/settings — CMS·설정",
          "/api/gallery, /api/gallery/upload, /api/gallery/media/[id] — 이미지",
          "/api/consultations — 상담",
          "/api/rooms*, /api/settlements* — 경영·동기화",
          "/api/visits, /api/visits/summary — 방문 로그·통계",
          "/api/locale* — 언어",
        ],
      },
      {
        heading: "6. 이미지 · PDF 운영",
        bullets: [
          "갤러리: sharp로 5MB 이하 맞춤, 클라이언트 사전 압축 가능",
          "시스템 설명서 PDF: public/manual/pdf/*.pdf (A4 가로, 좌측 화면·우측 설명)",
          "재생성: npx tsx scripts/generate-system-manuals.ts (한국어 폰트 자동 다운로드)",
        ],
      },
      {
        heading: "7. 배포 · 장애 대응",
        bullets: [
          "빌드 실패: TypeScript/ESLint, env 누락 확인",
          "로그인 실패: AUTH_SECRET·DB·시드 계정 확인, 쿠키 Secure(프로덕션)",
          "이미지 미표시: GalleryAsset id URL, 미들웨어/캐시",
          "번역 지연: facilities PUT maxDuration, 외부 번역 API 한도",
          "모바일 스크롤/헤더: public.css overflow·z-index·rd-scroll-lock",
        ],
      },
      {
        heading: "8. 보안 권장",
        bullets: [
          "관리 비밀번호를 저장소·채팅에 남기지 말 것",
          "운영 AUTH_SECRET 주기적 교체 검토",
          "CEO/basic/supervisor 계정 최소화·감사",
          "정산·개인정보 화면 캡처 공유 금지 정책",
        ],
      },
    ],
  },
  {
    slug: "mongodb",
    title: "몽고디비 콜렉션의 구조",
    lead:
      "Mongoose 모델 기준으로 주요 컬렉션의 용도·관계·운영 시 주의점을 정리합니다.",
    imageSrc: "/manual/ui-tech.svg",
    pdfFile: "mongodb-collections.pdf",
    category: "tech",
    accent: "mint",
    sectionImages: [
      "/manual/ui-tech.svg",
      "/manual/shots/cms-home.png",
      "/manual/shots/consultations.png",
      "/manual/shots/status.png",
      "/manual/shots/rooms.png",
      "/manual/ui-tech.svg",
      "/manual/ui-tech.svg",
    ],
    sections: [
      {
        heading: "1. 개요",
        paragraphs: [
          "스키마 정의는 src/models/*.ts 에 있습니다. 컬렉션 이름은 Mongoose 기본 규칙(복수형 등)을 따르며, 배포 DB에서 실제 이름을 확인하세요.",
          "아래는 논리 모델명 기준입니다.",
        ],
      },
      {
        heading: "2. 계정 · 설정",
        bullets: [
          "User: username, passwordHash, name, role(admin|staff|ceo|basic|supervisor), active",
          "SiteSettings: siteName, phone, notice, address, SNS URL, hero/about/map 이미지 등",
        ],
      },
      {
        heading: "3. 콘텐츠 · CMS",
        bullets: [
          "PageContent: 페이지 key별 title/subtitle/body, 시각 스타일·slotStyles",
          "StaticBundle: key=facilities | guide_steps, items[], sourceHash, customized",
          "Popup: 팝업 제목·이미지·기간·노출",
          "Gallery: 갤러리 항목 메타(title, imageUrl, category, sortOrder, active)",
          "GalleryAsset: mimeType, originalName, size, data(Binary) — /api/gallery/media/[id]",
          "TranslationCache: 번역 결과 캐시",
        ],
      },
      {
        heading: "4. 빈소 · 추모",
        bullets: [
          "Room: 빈소 현황/일정 관련 필드 (고인, 발인, 사진 URL, 가족 텍스트 등)",
          "Memorial: 추모글 등",
          "ThankYou: 감사 메시지 등 부가 콘텐츠",
        ],
        paragraphs: [
          "외부 FUNEIN 동기화 시 Room 데이터가 갱신될 수 있습니다. 수동 수정과 동기화 충돌에 주의하세요.",
        ],
      },
      {
        heading: "5. 업무 · 경영",
        bullets: [
          "Consultation: name, phone, status(new|contacted|closed), memo, adminNote, privacyAgreed",
          "FuneralLeader: 상조팀장 명단",
          "SmsLog: 문자 발송 이력, consultationIds 참조 가능",
          "Settlement: 정산 금액·결제·빈소·기간 등",
          "VisitLog: 방문 UV/PV 집계용 로그",
        ],
      },
      {
        heading: "6. 관계 · 삭제 시 주의",
        bullets: [
          "Gallery 항목의 imageUrl이 GalleryAsset을 가리키면, 다른 Page/Popup/Facility가 같은 URL을 쓰는지 확인 후 삭제",
          "Consultation 삭제 시 SMS 로그의 참조 id는 남을 수 있음",
          "StaticBundle customized=true 이면 코드 상수 FACILITIES로 덮어쓰지 않도록 설계됨",
          "User 비활성(active=false)으로 접근 차단 권장 (물리 삭제보다 안전)",
        ],
      },
      {
        heading: "7. 백업 · 점검 권장",
        bullets: [
          "정기적으로 users / sitesettings / staticbundles / pagecontents / galleryassets 백업",
          "디스크·DB 용량: galleryassets.data 증가 모니터링",
          "인덱스: username unique, 빈소·정산 조회 필드 확인",
        ],
      },
    ],
  },
];

export function getSystemManualDoc(slug: string) {
  return SYSTEM_MANUAL_DOCS.find((d) => d.slug === slug) ?? null;
}

export function systemManualPdfHref(doc: SystemManualDoc) {
  return `/manual/pdf/${doc.pdfFile}`;
}
