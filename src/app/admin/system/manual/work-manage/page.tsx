import { SystemDocLayout } from "@/components/admin/system/SystemDocLayout";

export default function ManualWorkManagePage() {
  return (
    <SystemDocLayout
      title="업무관리 사용설명서"
      lead="상담·상조팀장·SMS 등 일상 업무 메뉴입니다."
      imageSrc="/manual/work-manage.svg"
      imageAlt="업무관리 리스트示意"
    >
      <h2>상담 신청 리스트</h2>
      <p>
        홈페이지 빠른 상담 폼으로 접수된 건을 확인합니다. 연락완료·종료 처리 및
        삭제가 가능합니다.
      </p>
      <h2>상조팀장 등록</h2>
      <p>상조팀장 정보를 등록·수정합니다. 엑셀 가져오기 기능을 사용할 수 있습니다.</p>
      <h2>갤러리 · SMS</h2>
      <p>
        시설 사진은 갤러리에 업로드(5MB 초과 시 자동 축소) 후 CMS·시설 카드에
        연결합니다. SMS 메뉴에서 발송 이력을 관리합니다.
      </p>
    </SystemDocLayout>
  );
}