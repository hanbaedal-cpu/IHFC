import { SystemDocLayout } from "@/components/admin/system/SystemDocLayout";

export default function TechManualPage() {
  return (
    <SystemDocLayout
      title="테크니컬 매뉴얼"
      lead="개발·운영 시 참고할 명령과 환경 변수입니다."
      imageSrc="/manual/technical.svg"
      imageAlt="터미널·환경변수示意"
    >
      <h2>로컬 실행</h2>
      <pre className="system-doc-pre">
        {`npm install
cp .env.local.example .env.local   # MONGODB_URI, AUTH_SECRET 등
npm run dev`}
      </pre>
      <h2>빌드·배포</h2>
      <pre className="system-doc-pre">{`npm run build\nnpm run start`}</pre>
      <h2>주요 환경 변수</h2>
      <ul>
        <li><code>MONGODB_URI</code> — MongoDB 연결 문자열</li>
        <li><code>AUTH_SECRET</code> — 세션 JWT 서명</li>
        <li><code>ADMIN_PASSWORD</code>, <code>CEO_PASSWORD</code>, <code>BASIC_PASSWORD</code>, <code>SUPERVISOR_PASSWORD</code> — 시드 계정 동기화</li>
      </ul>
      <h2>시드</h2>
      <p>
        <code>npm run seed</code>로 관리자·CEO·basic·supervisor 계정과 기본 설정을
        맞출 수 있습니다.
      </p>
    </SystemDocLayout>
  );
}