import { connectDB } from "@/lib/mongodb";
import { FuneralLeader } from "@/models/FuneralLeader";
import { getSiteSettings } from "@/models/SiteSettings";
import { adConsentStatus } from "@/lib/ad-consent";
import { ConsentRespondClient } from "@/components/consent/ConsentRespondClient";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Props = { params: Promise<{ token: string }> };

export default async function ConsentPage({ params }: Props) {
  const { token } = await params;
  await connectDB();

  const [leader, settings] = await Promise.all([
    FuneralLeader.findOne({ consentToken: token }).lean(),
    getSiteSettings(),
  ]);

  const siteName = settings.siteName || "근로복지공단 인천병원 장례식장";
  const phone = settings.phone || "032-500-0444";

  if (!leader || leader.active === false) {
    return (
      <main className="consent-page">
        <div className="consent-card">
          <p className="consent-brand">{siteName}</p>
          <h1>링크를 확인할 수 없습니다</h1>
          <p className="consent-lead">
            유효하지 않거나 만료된 동의 요청 링크입니다. 새로 받은 문자의
            링크로 다시 접속해 주세요.
          </p>
          <p className="consent-phone">문의 {phone}</p>
        </div>
      </main>
    );
  }

  const status = adConsentStatus(leader.adConsent as boolean | null);

  return (
    <main className="consent-page">
      <div className="consent-card">
        <p className="consent-brand">{siteName}</p>
        <h1>광고성 문자 수신 동의</h1>
        <p className="consent-lead">
          {leader.name}님, {siteName}에서 보내는 행사·안내 등 광고성 문자
          수신에 동의하시겠습니까?
        </p>
        <ConsentRespondClient
          token={token}
          initialStatus={status}
          sitePhone={phone}
        />
      </div>
    </main>
  );
}
