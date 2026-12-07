import { SystemDocLayout } from "@/components/admin/system/SystemDocLayout";

export default function ManualHomepagePage() {
  return (
    <SystemDocLayout
      title="홈페이지 사용설명서"
      lead="방문객이 보는 공개 사이트(ichfuneral.com) 이용 안내입니다."
      imageSrc="/manual/homepage.svg"
      imageAlt="공개 홈페이지 구성示意"
    >
      <h2>주요 메뉴</h2>
      <ul>
        <li>장례식장 안내, 시설안내, 이용안내, 빈소현황, 오시는 길</li>
        <li>상단 공지 배너와 24시간 상담 전화</li>
        <li>빠른 상담 신청 폼(이름·연락처·개인정보 동의)</li>
      </ul>
      <h2>빈소현황</h2>
      <p>
        실시간에 가깝게 운영되는 빈소 목록을 확인합니다. 모바일에서는
        요약 표·상세 모달로 보기 쉽게 구성되어 있습니다.
      </p>
      <h2>시설안내</h2>
      <p>
        PC에서는 시설 사진을 클릭하면 확대(900×600)로 볼 수 있습니다. 모바일에서는
        카드 목록만 제공됩니다.
      </p>
      <h2>다국어</h2>
      <p>우측 상단 언어 전환으로 한국어·영어·중국어 페이지를 볼 수 있습니다.</p>
    </SystemDocLayout>
  );
}