export type ManualSection = {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
};

export type SystemManualDoc = {
  slug: string;
  title: string;
  lead: string;
  imageSrc: string;
  pdfFile: string;
  category: "manual" | "tech";
  sections: ManualSection[];
};

export const SYSTEM_MANUAL_DOCS: SystemManualDoc[] = [
  {
    slug: "homepage",
    title: "홈페이지 사용설명서",
    lead: "방문객이 보는 공개 사이트(ichfuneral.com) 이용 안내입니다.",
    imageSrc: "/manual/homepage.svg",
    pdfFile: "homepage-manual.pdf",
    category: "manual",
    sections: [
      {
        heading: "1. 사이트 개요",
        paragraphs: [
          "근로복지공단 인천병원 장례식장 공식 홈페이지입니다. PC·모바일 브라우저에서 이용할 수 있으며, 상단 공지·주요 메뉴·상담·빈소현황을 제공합니다.",
        ],
      },
      {
        heading: "2. 상단 메뉴",
        bullets: [
          "장례식장 안내: 소개·운영 안내",
          "시설안내: 빈소·부대시설 사진과 설명",
          "이용안내: 임종부터 발인까지의 절차",
          "빈소현황: 현재 안내 중인 빈소 목록",
          "오시는 길: 주소·연락처·지도",
        ],
      },
      {
        heading: "3. 빠른 상담 신청",
        paragraphs: [
          "이름·연락처를 입력하고 개인정보 수집·이용에 동의한 뒤 「상담 신청하기」를 누르면 접수됩니다. 긴급 시 상단·하단의 24시간 상담 전화로 연락해 주세요.",
        ],
      },
      {
        heading: "4. 빈소현황",
        paragraphs: [
          "빈소·고인명·사진·발인 등 안내 정보를 확인합니다. PC에서는 표 형태로, 모바일에서는 요약 표와 상세 모달로 볼 수 있습니다. 정보는 수시로 바뀔 수 있으니 방문 전 전화 확인을 권장합니다.",
        ],
      },
      {
        heading: "5. 시설안내 사진",
        paragraphs: [
          "PC에서는 시설 사진을 클릭하면 확대(기준 900×600)로 볼 수 있습니다. 모바일에서는 카드 목록만 제공됩니다.",
        ],
      },
      {
        heading: "6. 언어 전환",
        paragraphs: [
          "우측 상단 언어 전환으로 한국어·영어·중국어 화면을 전환할 수 있습니다. 일부 관리 메뉴는 한국어 기준입니다.",
        ],
      },
    ],
  },
  {
    slug: "site-manage",
    title: "홈페이지관리 사용설명서",
    lead: "CMS에서 공개 페이지 문구·이미지·시설 카드를 편집합니다.",
    imageSrc: "/manual/site-manage.svg",
    pdfFile: "site-manage-manual.pdf",
    category: "manual",
    sections: [
      {
        heading: "1. 진입 방법",
        paragraphs: [
          "관리자 로그인 후 상단 「홈페이지관리」에서 CMS 메뉴(홈, 장례식장 안내, 시설안내, 이용안내, 빈소현황, 오시는 길)를 선택합니다.",
        ],
      },
      {
        heading: "2. 텍스트·스타일 편집",
        bullets: [
          "미리보기에서 제목·본문 등 블록을 클릭하면 우측 패널이 열립니다.",
          "문구, 글꼴, 글자 크기, 색상, 배경을 수정할 수 있습니다.",
          "「저장」을 눌러야 공개 사이트에 반영됩니다. 한국어 원문 기준으로 영어·중국어가 자동 번역될 수 있습니다.",
        ],
      },
      {
        heading: "3. 시설안내 카드",
        bullets: [
          "시설 카드를 클릭해 이미지(갤러리 선택)·이름·면적·설명을 수정합니다.",
          "「▲ 앞으로 / ▼ 뒤로」또는 표시 순서 목록으로 공개 페이지 순서를 바꿉니다.",
          "「+ 카드 추가」「카드 삭제」로 시설 항목을 늘리거나 줄입니다.",
          "반드시 「저장」을 눌러 반영합니다.",
        ],
      },
      {
        heading: "4. 부가 설정",
        paragraphs: [
          "팝업, 갤러리, SNS 링크, 사이트 기본 설정(상호·전화·공지 등)은 홈페이지관리 하위 메뉴에서 관리합니다. 갤러리 이미지는 최대 5MB로 저장되며, 초과 시 자동 축소됩니다.",
        ],
      },
    ],
  },
  {
    slug: "work-manage",
    title: "업무관리 사용설명서",
    lead: "상담 신청·상조팀장·문자 등 일상 업무 화면입니다.",
    imageSrc: "/manual/work-manage.svg",
    pdfFile: "work-manage-manual.pdf",
    category: "manual",
    sections: [
      {
        heading: "1. 상담 신청 리스트",
        bullets: [
          "공개 사이트의 상담 신청이 목록으로 쌓입니다.",
          "「연락완료」「종료」로 상태를 바꾸고, 「삭제」로 불필요한 건을 제거할 수 있습니다.",
        ],
      },
      {
        heading: "2. 상조팀장 등록",
        paragraphs: [
          "상조팀장(장례지도 관련) 정보를 등록·수정·삭제하고, 엑셀 등으로 일괄 반영할 수 있는 화면입니다. 현장 운영 정책에 맞게 최신 명단을 유지하세요.",
        ],
      },
      {
        heading: "3. 문자(SMS) 등",
        paragraphs: [
          "업무관리 하위 메뉴에서 문자 발송·이력 등 운영 기능을 사용할 수 있습니다. 발송 전 수신 번호와 내용을 다시 확인하세요.",
        ],
      },
      {
        heading: "4. 권한",
        paragraphs: [
          "admin·staff·ceo·basic·supervisor 계정이 업무관리에 접근할 수 있습니다.",
        ],
      },
    ],
  },
  {
    slug: "mgmt-manage",
    title: "경영관리 사용설명서",
    lead: "빈소 일정·현황·정산 등 경영용 데이터입니다.",
    imageSrc: "/manual/mgmt-manage.svg",
    pdfFile: "mgmt-manage-manual.pdf",
    category: "manual",
    sections: [
      {
        heading: "1. 대상 권한",
        paragraphs: [
          "경영관리 메뉴는 ceo·basic·supervisor 역할에서 사용할 수 있습니다.",
        ],
      },
      {
        heading: "2. 빈소 일정표",
        paragraphs: [
          "빈소별 일정·운영 정보를 조회·관리합니다. 공개 빈소현황과 연계되는 데이터를 다룰 때는 저장 전 내용을 확인하세요.",
        ],
      },
      {
        heading: "3. 상주/빈소 현황",
        paragraphs: [
          "상주·빈소 운영 현황을 확인하고 경영 보고용으로 활용합니다.",
        ],
      },
      {
        heading: "4. 정산 조회",
        paragraphs: [
          "정산·매출 관련 데이터를 조회합니다. 외부 동기화·가져오기 기능이 있는 경우 실행 전 기간·대상을 확인하세요.",
        ],
      },
      {
        heading: "5. 방문 통계 위치",
        paragraphs: [
          "방문 통계는 「시스템관리 → 방문 통계」로 이동했습니다. 경영관리 메뉴에는 더 이상 포함되지 않습니다.",
        ],
      },
    ],
  },
  {
    slug: "architecture",
    title: "시스템 구조",
    lead: "서비스 구성·역할·주요 경로를 정리한 기술 개요입니다.",
    imageSrc: "/manual/architecture.svg",
    pdfFile: "architecture.pdf",
    category: "tech",
    sections: [
      {
        heading: "1. 스택",
        bullets: [
          "Next.js(App Router) + React + TypeScript",
          "MongoDB(Mongoose) 데이터 저장",
          "배포: Node 20 환경(예: Render)",
          "인증: JWT 쿠키(ihfc_session)",
        ],
      },
      {
        heading: "2. 공개 영역",
        paragraphs: [
          "/, /about, /facilities, /guide, /status, /location, /sitemap 및 다국어 로케일. 상담 API·갤러리 미디어 공개 조회 등이 포함됩니다.",
        ],
      },
      {
        heading: "3. 관리 영역 (/admin)",
        bullets: [
          "홈페이지관리: CMS·갤러리·팝업·설정",
          "업무관리: 상담·상조팀장·SMS 등",
          "경영관리: 빈소 일정·현황·정산",
          "시스템관리: 설명서·기술문서·방문통계",
        ],
      },
      {
        heading: "4. 역할",
        bullets: [
          "admin / staff: 홈페이지관리 · 업무관리",
          "basic / ceo / supervisor: 홈페이지관리 · 업무관리 · 경영관리 · 시스템관리",
          "로그인 시 ensure*Seed로 계정·비밀번호가 환경값과 동기화됩니다.",
        ],
      },
    ],
  },
  {
    slug: "technical",
    title: "테크니컬 매뉴얼",
    lead: "개발·운영 시 참고하는 기술 매뉴얼입니다.",
    imageSrc: "/manual/technical.svg",
    pdfFile: "technical-manual.pdf",
    category: "tech",
    sections: [
      {
        heading: "1. 환경 변수(요약)",
        bullets: [
          "AUTH_SECRET: 세션 JWT 서명",
          "MONGODB_URI: DB 연결",
          "ADMIN_USERNAME / ADMIN_PASSWORD",
          "CEO_USERNAME / CEO_PASSWORD",
          "BASIC_USERNAME / BASIC_PASSWORD (기본 basic / haesoo.4949!)",
          "SUPERVISOR_USERNAME / SUPERVISOR_PASSWORD",
        ],
      },
      {
        heading: "2. 시드",
        paragraphs: [
          "npm run seed 또는 로그인 시 ensureAdminSeed / ensureCeoSeed / ensureBasicSeed / ensureSupervisorSeed가 계정을 맞춥니다.",
        ],
      },
      {
        heading: "3. 미들웨어",
        paragraphs: [
          "src/middleware.ts에서 /admin 경로를 보호합니다. 경영 경로(rooms, room-status, settlements)와 시스템 경로(/admin/system)는 역할에 따라 접근이 제한됩니다. /admin/visits는 /admin/system/visits로 리다이렉트됩니다.",
        ],
      },
      {
        heading: "4. CMS·번역",
        paragraphs: [
          "페이지·시설 번들 저장 시 번역 파이프라인이 동작할 수 있습니다. maxDuration이 긴 API가 있으므로 타임아웃 환경에 유의하세요.",
        ],
      },
      {
        heading: "5. 갤러리 업로드",
        paragraphs: [
          "이미지는 MongoDB GalleryAsset에 저장됩니다. 5MB 초과 시 sharp로 축소하며, 클라이언트에서도 사전 압축할 수 있습니다.",
        ],
      },
    ],
  },
  {
    slug: "mongodb",
    title: "몽고디비 콜렉션의 구조",
    lead: "주요 컬렉션과 용도를 정리합니다.",
    imageSrc: "/manual/mongodb.svg",
    pdfFile: "mongodb-collections.pdf",
    category: "tech",
    sections: [
      {
        heading: "1. 계정·설정",
        bullets: [
          "users: 관리 계정(role, passwordHash 등)",
          "sitesettings: 상호·전화·공지·SNS·지도 이미지 등",
        ],
      },
      {
        heading: "2. 콘텐츠",
        bullets: [
          "pagecontents: 페이지별 제목·본문·비주얼",
          "staticbundles: facilities / guide_steps 번들",
          "galleries / galleryassets: 갤러리 메타·바이너리",
          "popups: 팝업",
        ],
      },
      {
        heading: "3. 운영 데이터",
        bullets: [
          "consultations: 상담 신청",
          "funeralleaders: 상조팀장",
          "rooms / memorials: 빈소·추모 관련",
          "settlements: 정산",
          "visitlogs: 방문 통계",
          "smslogs: 문자 이력",
        ],
      },
      {
        heading: "4. 기타",
        bullets: [
          "translationcaches: 번역 캐시",
          "thankyous: 감사 메시지 등",
        ],
        paragraphs: [
          "스키마는 src/models/*.ts를 기준으로 하며, 운영 중 필드가 확장될 수 있습니다.",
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
