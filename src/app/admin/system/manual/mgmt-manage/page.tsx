import { SystemDocLayout } from "@/components/admin/system/SystemDocLayout";

export default function ManualMgmtManagePage() {
  return (
    <SystemDocLayout
      title="경영관리 사용설명서"
      lead="빈소 일정·현황·정산 등 경영용 데이터입니다. (ceo · supervisor 권한)"
      imageSrc="/manual/mgmt-manage.svg"
      imageAlt="경영관리示意"
    >
      <h2>빈소 일정표</h2>
      <p>빈소별 장례 일정을 등록하고 fune.in 연동 데이터를 반영합니다.</p>
      <h2>상주/빈소 현황</h2>
      <p>운영 중인 빈소·고인 정보를 조회·관리합니다.</p>
      <h2>정산 조회</h2>
      <p>정산 데이터를 조회·가져오기 합니다. 엑셀 연동 스크립트는 서버 관리자가 운영합니다.</p>
      <h2>방문 통계</h2>
      <p>
        방문 통계는 <strong>시스템관리 → 방문 통계</strong>로 이동했습니다.
      </p>
    </SystemDocLayout>
  );
}