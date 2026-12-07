import Link from "next/link";

export const dynamic = "force-dynamic";

function maskSecret(value: string | undefined) {
  const v = (value || "").trim();
  if (!v) return "미설정";
  if (v.length <= 6) return "설정됨 (****)";
  return `설정됨 (${v.slice(0, 4)}…${v.slice(-2)})`;
}

export default function SystemSolapiPage() {
  const apiKey = process.env.SOLAPI_API_KEY;
  const apiSecret = process.env.SOLAPI_API_SECRET;
  const sender = process.env.SOLAPI_SENDER || "0325000444";
  const pfId = process.env.SOLAPI_KAKAO_PF_ID;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://ichfuneral.com";

  const ready = !!(apiKey && apiSecret);

  return (
    <div>
      <h1>솔라피·카카오톡 연동</h1>
      <p className="admin-gallery-lead">
        문자(SMS/MMS)·동의 요청·수신차단 동기화·카카오톡 발송에 쓰는 솔라피
        연동 상태를 확인합니다. 키 값은 일부만 표시됩니다.
      </p>

      <div className={`msg ${ready ? "ok" : "err"}`}>
        {ready
          ? "솔라피 API Key가 설정되어 있습니다."
          : "SOLAPI_API_KEY / SOLAPI_API_SECRET이 없습니다. 모의 발송만 가능합니다."}
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>항목</th>
              <th>값</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>SOLAPI_API_KEY</td>
              <td>{maskSecret(apiKey)}</td>
            </tr>
            <tr>
              <td>SOLAPI_API_SECRET</td>
              <td>{apiSecret?.trim() ? "설정됨 (숨김)" : "미설정"}</td>
            </tr>
            <tr>
              <td>SOLAPI_SENDER (발신번호)</td>
              <td>{sender}</td>
            </tr>
            <tr>
              <td>SOLAPI_KAKAO_PF_ID (카카오 채널)</td>
              <td>{pfId?.trim() ? maskSecret(pfId) : "미설정 (화면에서 채널 선택 가능)"}</td>
            </tr>
            <tr>
              <td>사이트 URL</td>
              <td>{siteUrl}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2 style={{ marginTop: "1.4rem" }}>권한 체크리스트</h2>
      <ul style={{ lineHeight: 1.7, color: "#374151" }}>
        <li>
          문자 발송: <code>message:send-sms</code>, <code>message:send-lms</code> 등
        </li>
        <li>
          수신차단 동기화: <code>block:read</code> (없으면 Forbidden)
        </li>
        <li>카카오 알림톡/친구톡: 솔라피 콘솔에서 카카오 채널·템플릿 연동 + 발송 권한</li>
      </ul>

      <h2 style={{ marginTop: "1.4rem" }}>업무 화면 바로가기</h2>
      <div className="inline-actions" style={{ flexWrap: "wrap", gap: "0.5rem" }}>
        <Link className="btn btn-primary" href="/admin/system/kakao">
          카카오톡 보내기
        </Link>
        <Link className="btn btn-ghost" href="/admin/sms">
          SMS, MMS 발송
        </Link>
        <Link className="btn btn-ghost" href="/admin/consent-request">
          동의 요청 발송
        </Link>
        <Link className="btn btn-ghost" href="/admin/sms-status">
          문자 수신 현황
        </Link>
      </div>

      <p style={{ marginTop: "1.2rem", color: "#6b7280", fontSize: "0.92rem" }}>
        환경변수 변경 후 서버(Render 등)를 재배포해야 반영됩니다. API Key는
        솔라피 콘솔 → 개발 → API Key에서 권한을 포함해 새로 발급하는 경우가
        많습니다.
      </p>
    </div>
  );
}
