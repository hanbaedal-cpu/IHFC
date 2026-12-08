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
      "/manual/shots/home.png",
      "/manual/shots/home.png",
      "/manual/shots/home.png",
      "/manual/shots/facilities.png",
      "/manual/shots/guide.png",
      "/manual/shots/status.png",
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
        heading: "2. 사이트 개요 · 상단 메뉴 순서",
        paragraphs: [
          "근로복지공단 인천병원 장례식장 공식 웹사이트입니다. PC·태블릿·스마트폰 브라우저에서 이용할 수 있습니다.",
          "상단 메뉴·소메뉴는 아래 화면 순서와 같습니다. (로고 클릭 = 메인홈)",
        ],
        bullets: [
          "메인홈 (/)",
          "장례식장안내 (/about)",
          "시설안내 (/facilities)",
          "이용안내 (/guide)",
          "빈소현황 (/status)",
          "오시는길 (/location)",
          "다국어: 한국어 · 영어 · 중국어 / 긴급 연락: 「24시간 상담」 전화",
        ],
      },
      {
        heading: "3. 메인홈",
        imageSrc: "/manual/shots/home.png",
        imageCaption: "메인홈 · 히어로·상담",
        paragraphs: [
          "첫 화면은 히어로(좌측 안내·CTA)와 빠른 상담 신청(우측)이 한 구성으로 보입니다.",
          "아래로 스크롤하면 장례식장안내·시설·이용·빈소현황·오시는길 요약이 이어지며, 각 상세는 상단 소메뉴에서 열 수 있습니다.",
        ],
        bullets: [
          "히어로 CTA: 빈소 현황 확인 · 상담 전화",
          "포인트: 24시간 연중무휴, 고인 이송 지원, 전문 장례지도사 상담",
          "상담 신청: 이름·연락처·개인정보 동의 후 접수 → 업무관리 「상담 신청 리스트」에서 처리",
        ],
      },
      {
        heading: "4. 장례식장안내",
        imageSrc: "/manual/shots/home.png",
        imageCaption: "장례식장안내",
        paragraphs: [
          "식장 소개, 대표 사진, 운영 안내 문구를 확인합니다. (/about)",
        ],
        bullets: [
          "대표 이미지와 제목·본문",
          "24시간·빈소 수 등 요약 지표가 함께 보일 수 있습니다.",
        ],
      },
      {
        heading: "5. 시설안내",
        imageSrc: "/manual/shots/facilities.png",
        imageCaption: "시설안내",
        paragraphs: [
          "빈소·입관실·안치실·샤워실·휴게실·조리실 등 시설을 카드로 안내합니다. (/facilities)",
        ],
        bullets: [
          "PC: 사진 클릭 시 확대(기준 900×600). 「닫기」·배경·Esc로 닫기",
          "모바일: 확대 없이 카드 목록만 표시",
        ],
      },
      {
        heading: "6. 이용안내",
        imageSrc: "/manual/shots/guide.png",
        imageCaption: "이용안내",
        paragraphs: [
          "임종~발인까지 단계별 체크리스트형 안내를 제공합니다. (/guide)",
        ],
        bullets: [
          "사전 상담 · 임종 후 이동 · 빈소 이용 · 발인 등 단계 카드",
          "하단 24시간 상담 전화 안내",
        ],
      },
      {
        heading: "7. 빈소현황",
        imageSrc: "/manual/shots/status.png",
        imageCaption: "빈소현황",
        paragraphs: [
          "현재 안내 중인 빈소·고인·발인 정보를 표로 확인합니다. (/status)",
        ],
        bullets: [
          "PC: 넓은 표 + 「상세」 모달 / 모바일: 요약 표",
          "표시 순서 예: 101→102→201→202→무빈소→가족장",
          "방문·조문 전 전화로 재확인을 권장합니다.",
        ],
      },
      {
        heading: "8. 오시는길",
        imageSrc: "/manual/shots/guide.png",
        imageCaption: "오시는길",
        paragraphs: [
          "주소·전화·지도·대중교통·주차 안내를 제공합니다. (/location)",
        ],
        bullets: [
          "지도 이미지 또는 Google 지도 임베드",
          "주소 복사 · 전화 연결 버튼",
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
      "소메뉴 순서(메인홈 → 장례식장안내 → 시설안내 → 이용안내 → 빈소현황 → 오시는길 → SNS → 팝업)로 CMS 편집을 안내합니다.",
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
          "로그인 후 「홈페이지관리」 소메뉴 순서대로 편집합니다. 주소 예: /admin/cms?slug=home",
        ],
        bullets: [
          "메인홈 → 장례식장안내 → 시설안내 → 이용안내 → 빈소현황 → 오시는길",
          "부가: SNS 관리 → 팝업 관리",
          "이미지 저장소는 업무관리 「갤러리」",
        ],
      },
      {
        heading: "2. 슬롯 편집 패널 (공통 · 상세)",
        imageSrc: "/manual/shots/cms-slot-edit.png",
        imageCaption: "슬롯 편집 실제 화면",
        paragraphs: [
          "미리보기에서 문구·이미지 영역을 클릭하면 우측(또는 하단)에 「슬롯 편집」 패널이 열립니다. 패널 상단에 경로(예: home.heroTitle, about.body)가 표시됩니다.",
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
          "메인홈 편집은 첨부·공개 첫 화면과 같은 「히어로 + 빠른 상담」만 다룹니다. /admin/cms?slug=home",
          "장례식장안내·시설·이용·빈소현황·오시는길은 아래 각 소메뉴에서 따로 편집합니다.",
        ],
        bullets: [
          "배경 이미지(heroImage) · 히어로 그라데이션(heroMask)",
          "서브문구(heroEyebrow) · 제목(heroTitle) · 설명(heroSubtitle)",
          "상담 전화(phone), 상담 라벨·제목·설명, 이름/연락처 안내, 신청 버튼 문구",
          "상담 카드 스타일(consultCard) · 히어로 텍스트 스타일(heroCopy)",
          "편집: 미리보기 클릭 → 슬롯 편집 → 「저장」",
        ],
      },
      {
        heading: "4. 장례식장안내 (slug=about)",
        imageSrc: "/manual/shots/home.png",
        imageCaption: "장례식장안내 페이지",
        paragraphs: [
          "독립 안내 페이지(/about)와 홈 하단 소개 블록에 쓰이는 대표 이미지·제목·본문을 편집합니다. /admin/cms?slug=about",
        ],
        bullets: [
          "대표 이미지(pageImage)",
          "제목(title) · 본문(body) · 본문 영역 스타일(textBlock)",
          "저장 후 공개 /about · 홈 소개 영역 · 다국어 표시 확인",
        ],
      },
      {
        heading: "5. 시설안내 (slug=facilities)",
        imageSrc: "/manual/shots/facilities.png",
        imageCaption: "시설안내 · 카드 편집",
        paragraphs: [
          "시설 카드(빈소·안치실·입관실 등)를 편집합니다. /admin/cms?slug=facilities",
        ],
        bullets: [
          "페이지 제목·본문 슬롯 편집",
          "카드 이미지: 갤러리에서 선택 (업무관리 「갤러리」에 먼저 업로드 권장)",
          "구분(면적)·이름·설명 · 순서 ▲/▼ · 추가/삭제",
          "이름은 필수. 저장 후 공개 /facilities 확인",
        ],
      },
      {
        heading: "6. 이용안내 (slug=guide)",
        imageSrc: "/manual/shots/guide.png",
        imageCaption: "이용안내 · 단계 편집",
        paragraphs: [
          "임종~발인 단계 카드를 편집합니다. /admin/cms?slug=guide",
        ],
        bullets: [
          "페이지 제목·본문 슬롯",
          "단계 카드: 제목·기간(메타)·체크리스트 · 순서·추가/삭제 후 저장",
        ],
      },
      {
        heading: "7. 빈소현황 (slug=status)",
        imageSrc: "/manual/shots/status.png",
        imageCaption: "빈소현황 페이지",
        paragraphs: [
          "공개 빈소현황(/status)의 안내 문구·스타일을 편집합니다. 표 데이터는 경영관리·동기화 쪽입니다. /admin/cms?slug=status",
        ],
        bullets: [
          "제목·본문 슬롯으로 안내 문장 수정",
          "빈소 목록 자체는 CMS 슬롯이 아님",
        ],
      },
      {
        heading: "8. 오시는길 (slug=location)",
        imageSrc: "/manual/shots/cms-home.png",
        imageCaption: "오시는길 · CMS 편집",
        paragraphs: [
          "주소·전화·교통 안내·지도 이미지를 편집합니다. /admin/cms?slug=location",
        ],
        bullets: [
          "제목·본문·교통 안내 필드",
          "지도 이미지(locationMapUrl)가 있으면 공개 화면에 이미지 표시, 없으면 Google 지도",
          "저장 후 공개 /location 확인",
        ],
      },
      {
        heading: "9. SNS 관리",
        imageSrc: "/manual/shots/gallery.png",
        imageCaption: "SNS 관리",
        paragraphs: [
          "홈페이지관리 부가 메뉴의 첫 번째입니다. (/admin/sns)",
        ],
        bullets: [
          "페이스북 · 인스타그램 · 유튜브 · 네이버 블로그 링크",
          "저장 후 공개 푸터·SNS 아이콘 확인",
        ],
      },
      {
        heading: "10. 팝업 관리",
        imageSrc: "/manual/shots/gallery.png",
        imageCaption: "팝업 관리",
        paragraphs: [
          "홈페이지관리 부가 메뉴의 두 번째입니다. (/admin/popups)",
        ],
        bullets: [
          "공개 진입 시 배너/공지 팝업 등록·기간·노출",
          "이미지는 업무관리 「갤러리」에 올린 뒤 연결 권장",
        ],
      },
      {
        heading: "11. 운영 팁 · 주의",
        imageSrc: "/manual/shots/cms-slot-edit.png",
        imageCaption: "저장 전 확인",
        bullets: [
          "슬롯을 바꾼 뒤 반드시 「저장」(이미지 선택만으로는 반영되지 않음)",
          "시크릿 창·로그아웃 상태로 공개 페이지 재확인",
          "시설 사진은 목록·확대 구도가 같도록 상단이 중요한 컷 권장",
          "이미지 저장소는 업무관리 「갤러리」",
          "「기본값으로 초기화」는 시드/코드 기준으로 되돌리므로 실행 전 확인",
        ],
      },
    ],
  },
  {
    slug: "work-manage",
    title: "업무관리 사용설명서",
    lead:
      "소메뉴 순서(상담 신청 리스트 → 상조팀장 등록 → SMS/MMS → 동의 요청 발송 → 문자 수신 현황 → 갤러리)로 안내합니다.",
    imageSrc: "/manual/shots/consultations.png",
    pdfFile: "work-manage-manual.pdf",
    category: "manual",
    accent: "rose",
    sectionImages: [
      "/manual/shots/consultations.png",
      "/manual/shots/consultations.png",
      "/manual/shots/consultations.png",
      "/manual/shots/leaders.png",
      "/manual/shots/sms.png",
      "/manual/shots/sms.png",
      "/manual/shots/leaders.png",
      "/manual/shots/gallery.png",
      "/manual/shots/consultations.png",
    ],
    sections: [
      {
        heading: "1. 문서 목적과 대상",
        imageSrc: "/manual/shots/consultations.png",
        imageCaption: "업무관리 · 상담 신청 리스트",
        paragraphs: [
          "본 문서는 현장·사무 담당자가 「업무관리」 소메뉴를 화면 순서대로 처리하는 방법을 안내합니다.",
          "홈페이지 문구·시설 카드 편집은 「홈페이지관리 사용설명서」, 빈소·정산은 「경영관리 사용설명서」를 참고하세요.",
        ],
        bullets: [
          "대상 권한: admin · staff · ceo · basic · supervisor",
          "진입: 좌측(또는 상단) 「업무관리」",
        ],
      },
      {
        heading: "2. 메뉴 구성 (소메뉴 순서)",
        imageSrc: "/manual/shots/consultations.png",
        imageCaption: "업무관리 메뉴 화면",
        paragraphs: [
          "메뉴에 보이는 순서와 설명서 소제목 순서가 같습니다.",
        ],
        bullets: [
          "상담 신청 리스트 (/admin/consultations)",
          "상조팀장 등록 (/admin/consultations/status)",
          "SMS, MMS 발송 (/admin/sms)",
          "동의 요청 발송 (/admin/consent-request)",
          "문자 수신 현황 (/admin/sms-status)",
          "갤러리 (/admin/gallery)",
        ],
      },
      {
        heading: "3. 상담 신청 리스트",
        imageSrc: "/manual/shots/consultations.png",
        imageCaption: "상담 신청 리스트",
        paragraphs: [
          "공개 홈의 「빠른 상담 신청」으로 들어온 요청이 최신순으로 표시됩니다.",
        ],
        bullets: [
          "상태: new(신규) → contacted(연락완료) → closed(종료)",
          "「연락완료」 / 「종료」 / 「삭제」(삭제는 신중히)",
          "처리 후 목록이 안 바뀌면 새로고침",
        ],
      },
      {
        heading: "4. 상조팀장 등록",
        imageSrc: "/manual/shots/leaders.png",
        imageCaption: "상조팀장 등록",
        paragraphs: [
          "문자·동의 요청의 수신 대상이 되는 상조팀장을 등록·수정·삭제합니다.",
        ],
        bullets: [
          "「신규등록」: 이름·연락처 등 필수값 후 저장",
          "「엑셀등록」: 양식·용량·중복 확인 후 가져오기",
          "검색 · 「중복만 보기」 · 행 단위 수정/삭제",
        ],
      },
      {
        heading: "5. SMS, MMS 발송",
        imageSrc: "/manual/shots/sms.png",
        imageCaption: "SMS, MMS 발송",
        paragraphs: [
          "등록된 상조팀장 중 광고 수신 동의·미차단 대상을 선택해 SMS/MMS를 발송합니다.",
        ],
        bullets: [
          "광고 표기: (광고)[업체명] · 하단 업체명·전화·무료수신거부 080-500-4233",
          "야간(21:00~08:00) 광고 발송 차단",
          "「미리보기」로 최종 문구 확인 후 발송",
          "동의하지 않았거나 수신차단된 번호는 발송 대상에서 제외",
        ],
      },
      {
        heading: "6. 동의 요청 발송",
        imageSrc: "/manual/shots/sms.png",
        imageCaption: "동의 요청 발송",
        paragraphs: [
          "광고성 문자 수신 동의 링크를 상조팀장에게 보냅니다. (/admin/consent-request)",
          "동의 요청 문자에도 (광고) 표기·푸터가 붙으며, 야간 시간대에는 발송할 수 없습니다.",
        ],
        bullets: [
          "필터: 미동의(미확인+거부) · 미확인만 · 거부만 등",
          "선택 발송 또는 필터 대상 일괄 발송",
          "수신차단 대상은 제외",
          "수신자가 링크에서 동의/거부 → 「문자 수신 현황」에 반영",
        ],
      },
      {
        heading: "7. 문자 수신 현황",
        imageSrc: "/manual/shots/leaders.png",
        imageCaption: "문자 수신 현황",
        paragraphs: [
          "상조팀장별 광고 수신 동의·미확인·거부·수신차단 상태를 조회합니다. (/admin/sms-status)",
        ],
        bullets: [
          "탭/필터: 전체 · 동의 · 미확인 · 거부 · 수신차단",
          "솔라피 수신거부 목록과 동기화할 수 있음(권한·연동 설정 필요)",
          "광고 발송 전 동의·차단 상태를 여기서 먼저 확인",
        ],
      },
      {
        heading: "8. 갤러리",
        imageSrc: "/manual/shots/gallery.png",
        imageCaption: "갤러리",
        paragraphs: [
          "CMS·시설 카드·팝업에서 쓰는 공용 이미지 저장소입니다. (/admin/gallery)",
        ],
        bullets: [
          "사진 등록 → 분류·제목·순서·사용함 설정",
          "5MB 초과 시 자동 축소",
          "카드에서 수정·다운로드·삭제",
        ],
      },
      {
        heading: "9. 일일 업무 체크리스트 (권장)",
        imageSrc: "/manual/shots/consultations.png",
        imageCaption: "일일 점검 흐름",
        bullets: [
          "오전: 신규 상담 확인 → 연락완료/종료",
          "동의 미확인 건: 동의 요청 발송 → 수신 현황 점검",
          "광고 문자 전: 수신 현황·미리보기·야간 여부 확인",
          "사진 교체: 갤러리 업로드 → 홈페이지관리 연결 → 저장",
          "퇴근 전: 미처리 상담 잔여 확인",
        ],
      },
    ],
  },
  {
    slug: "mgmt-manage",
    title: "경영관리 사용설명서",
    lead:
      "소메뉴 순서(빈소 일정표 → 상주/빈소 현황 → 정산 조회)로 경영 화면을 안내합니다.",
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
        heading: "2. 메뉴 구성 (소메뉴 순서)",
        imageSrc: "/manual/shots/rooms.png",
        imageCaption: "경영관리 메뉴",
        paragraphs: [
          "메뉴에 보이는 순서와 설명서 소제목 순서가 같습니다. 방문 통계·카카오는 시스템관리에 있습니다.",
        ],
        bullets: [
          "빈소 일정표 (/admin/rooms)",
          "상주/빈소 현황 (/admin/room-status)",
          "정산 조회 (/admin/settlements)",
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
    slug: "system-ops",
    title: "시스템관리 운영 설명서",
    lead:
      "시스템관리 운영 소메뉴 순서(방문 통계 → 카카오톡 보내기 → 솔라피·카카오톡 연동)로 안내합니다.",
    imageSrc: "/manual/shots/cms-home.png",
    pdfFile: "system-ops-manual.pdf",
    category: "manual",
    accent: "mint",
    sectionImages: [
      "/manual/shots/cms-home.png",
      "/manual/shots/cms-home.png",
      "/manual/shots/sms.png",
      "/manual/ui-tech.svg",
    ],
    sections: [
      {
        heading: "1. 문서 목적과 대상",
        paragraphs: [
          "본 문서는 시스템관리의 「운영」 소메뉴를 화면 순서대로 안내합니다.",
          "사용설명서(홈·홈페이지관리·업무·경영)와 테크니컬 문서는 같은 시스템관리 메뉴의 위쪽 그룹에 있습니다.",
        ],
        bullets: [
          "대상 권한: ceo · basic · supervisor (canAccessSystem)",
          "진입: 좌측 「시스템관리」",
        ],
      },
      {
        heading: "2. 메뉴 구성 (소메뉴 순서)",
        paragraphs: [
          "운영 그룹 메뉴 순서와 설명서 소제목 순서가 같습니다.",
        ],
        bullets: [
          "방문 통계 (/admin/system/visits)",
          "카카오톡 보내기 (/admin/system/kakao)",
          "솔라피·카카오톡 연동 (/admin/system/solapi)",
        ],
      },
      {
        heading: "3. 방문 통계",
        imageSrc: "/manual/shots/cms-home.png",
        imageCaption: "방문 통계",
        paragraphs: [
          "공개 홈페이지 방문(UV/PV)과 직원(관리자) 페이지뷰를 집계합니다. (/admin/system/visits)",
        ],
        bullets: [
          "기간·지표를 확인해 공개 유입과 관리자 사용량을 구분",
          "구주소 /admin/visits 는 이 화면으로 자동 이동",
        ],
      },
      {
        heading: "4. 카카오톡 보내기",
        imageSrc: "/manual/shots/sms.png",
        imageCaption: "카카오톡 보내기",
        paragraphs: [
          "상조팀장 등 수신자를 선택해 솔라피 카카오(알림톡/친구톡)를 발송합니다. (/admin/system/kakao)",
          "문자 광고와 별도로, 채널·템플릿·발송 권한이 솔라피에 준비되어 있어야 합니다.",
        ],
        bullets: [
          "수신자: 상조팀장 목록에서 선택",
          "발송 전 솔라피·카카오톡 연동 화면에서 키·채널 상태 확인",
          "발송 이력은 화면에 남습니다",
          "구주소 /admin/kakao 는 이 화면으로 자동 이동",
        ],
      },
      {
        heading: "5. 솔라피·카카오톡 연동",
        imageSrc: "/manual/ui-tech.svg",
        imageCaption: "솔라피·카카오톡 연동",
        paragraphs: [
          "문자·동의 요청·수신차단 동기화·카카오 발송에 쓰는 솔라피 환경변수 상태를 확인합니다. (/admin/system/solapi)",
        ],
        bullets: [
          "SOLAPI_API_KEY / SOLAPI_API_SECRET / SOLAPI_SENDER",
          "SOLAPI_KAKAO_PF_ID (카카오 채널, 선택)",
          "권한 예: message:send-sms · message:send-lms · block:read · 카카오 발송",
          "환경변수 변경 후 서버 재배포 필요",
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
          "공개 소메뉴 순서: / → /about → /facilities → /guide → /status → /location (+ /sitemap)",
          "관리: /admin/* (로그인 필요). CMS는 /admin/cms?slug=...",
          "시스템관리: /admin/system/* (설명서 · 테크니컬 · 방문통계 · 카카오 · 솔라피)",
        ],
      },
      {
        heading: "4. 역할(Role) 매트릭스",
        bullets: [
          "admin / staff: 홈페이지관리 · 업무관리",
          "ceo / basic / supervisor: 홈페이지관리 · 업무관리 · 경영관리 · 시스템관리",
          "basic: 공개 헤더의 「24시간 상담」 CTA는 숨김 처리",
          "계정 시드: 로그인 시 ensure*Seed (기존 비밀번호는 기본 유지)",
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
          "시드 계정은 없을 때만 생성되고, 기존 비밀번호는 기본적으로 덮어쓰지 않습니다. 환경값으로 강제하려면 SEED_FORCE_PASSWORD=1 을 사용하세요.",
        ],
      },
      {
        heading: "3. 인증 · 세션",
        bullets: [
          "POST /api/auth/login → authenticateAdmin → setSessionCookie",
          "쿠키: ihfc_session, httpOnly, SameSite=lax, 7일",
          "GET /api/auth/me → 헤더 메뉴 노출 판단",
          "POST /api/auth/logout → 쿠키 삭제",
          "requireAdmin / requireCeo / requireSystem: API 권한 체크",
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
          "/admin/visits → /admin/system/visits, /admin/kakao → /admin/system/kakao 리다이렉트",
        ],
      },
      {
        heading: "5. 주요 API 그룹",
        bullets: [
          "/api/pages, /api/facilities, /api/guide-steps, /api/settings — CMS·설정",
          "/api/gallery, /api/gallery/upload, /api/gallery/media/[id] — 이미지",
          "/api/consultations, /api/ad-consent/* — 상담·동의",
          "/api/rooms*, /api/settlements* — 경영·동기화 (정산은 requireCeo)",
          "/api/visits*, /api/kakao — 시스템 (requireSystem)",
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
