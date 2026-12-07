import { SystemDocLayout } from "@/components/admin/system/SystemDocLayout";

export default function ManualSiteManagePage() {
  return (
    <SystemDocLayout
      title="홈페이지관리 사용설명서"
      lead="CMS에서 공개 페이지 문구·이미지·시설 카드를 편집합니다."
      imageSrc="/manual/site-manage.svg"
      imageAlt="CMS 화면示意"
    >
      <h2>진입</h2>
      <p>
        로그인 후 상단 <strong>홈페이지관리</strong> → CMS 메뉴(홈·장례식장 안내·시설
        등)를 선택합니다.
      </p>
      <h2>편집 방법</h2>
      <ul>
        <li>미리보기에서 제목·본문 블록을 클릭하면 우측 패널에서 텍스트·글꼴·색상을 수정합니다.</li>
        <li>저장 시 영어·중국어 번역이 자동 반영됩니다(한국어 원문 기준).</li>
        <li>시설안내 페이지에서는 카드를 클릭해 이미지(갤러리)·이름·설명을 편집합니다.</li>
      </ul>
      <h2>부가 설정</h2>
      <p>팝업, 갤러리, SNS 링크, 사이트 기본 설정 등은 홈페이지관리 하위 메뉴에서 관리합니다.</p>
    </SystemDocLayout>
  );
}