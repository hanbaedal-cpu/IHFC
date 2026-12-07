import { SystemDocLayout } from "@/components/admin/system/SystemDocLayout";

export default function TechArchitecturePage() {
  return (
    <SystemDocLayout
      title="시스템 구조"
      lead="IHFC(ichfuneral.com) 웹 애플리케이션 개요"
      imageSrc="/manual/architecture.svg"
      imageAlt="시스템 구조 다이어그램"
    >
      <h2>구성</h2>
      <ul>
        <li><strong>프론트·백엔드</strong>: Next.js App Router (React 19)</li>
        <li><strong>데이터</strong>: MongoDB (Mongoose)</li>
        <li><strong>인증</strong>: JWT 세션 쿠키(ihfc_session), 역할별 메뉴</li>
        <li><strong>배포</strong>: Node 20 · Render 등 PaaS</li>
      </ul>
      <h2>흐름</h2>
      <p>
        방문자는 공개 페이지를 조회하고 VisitLog에 PV/UV가 기록됩니다. 관리자는
        /admin 및 /api/* 경로로 CMS·업무·경영 기능을 사용합니다. 외부 fune.in
        API로 빈소·정산 동기화가 이루어질 수 있습니다.
      </p>
      <h2>역할</h2>
      <p>
        admin/staff(홈·업무), ceo/supervisor(+경영·시스템), basic(시스템 전용)으로
        메뉴와 미들웨어 경로가 분리됩니다.
      </p>
    </SystemDocLayout>
  );
}