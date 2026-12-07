import { SystemDocLayout } from "@/components/admin/system/SystemDocLayout";

const COLLECTIONS = [
  { name: "users", desc: "관리자 계정(역할·비밀번호 해시)" },
  { name: "sitesettings", desc: "사이트명·연락처·공지·SNS·이미지 URL" },
  { name: "pagecontents", desc: "CMS 페이지별 제목·본문·시각 스타일" },
  { name: "galleries", desc: "갤러리 항목 메타데이터" },
  { name: "galleryassets", desc: "갤러리 이미지 바이너리(MongoDB 저장)" },
  { name: "staticbundles", desc: "시설 카드·이용안내 단계(번역 포함)" },
  { name: "consultations", desc: "빠른 상담 신청" },
  { name: "rooms", desc: "빈소·장례 일정" },
  { name: "memorials", desc: "추모글" },
  { name: "settlements", desc: "정산 데이터" },
  { name: "funeralleaders", desc: "상조팀장" },
  { name: "popups", desc: "팝업 공지" },
  { name: "visitlogs", desc: "방문 로그(UV/PV)" },
  { name: "smslogs", desc: "SMS 발송 이력" },
  { name: "thankyous", desc: "감사 메시지 등" },
  { name: "translationcaches", desc: "자동 번역 캐시" },
];

export default function TechMongodbPage() {
  return (
    <SystemDocLayout
      title="몽고디비 콜렉션의 구조"
      lead="Mongoose 모델과 대응하는 주요 컬렉션입니다."
      imageSrc="/manual/mongodb.svg"
      imageAlt="MongoDB 컬렉션示意"
    >
      <p>
        실제 컬렉션 이름은 Mongoose가 소문자 복수형으로 생성합니다. 아래는
        도메인별 설명입니다.
      </p>
      <table className="system-doc-table">
        <thead>
          <tr>
            <th>컬렉션</th>
            <th>용도</th>
          </tr>
        </thead>
        <tbody>
          {COLLECTIONS.map((row) => (
            <tr key={row.name}>
              <td>
                <code>{row.name}</code>
              </td>
              <td>{row.desc}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </SystemDocLayout>
  );
}