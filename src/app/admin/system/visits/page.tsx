import { VisitStatsPanel } from "@/components/admin/VisitStatsPanel";

export default function SystemVisitsPage() {
  return (
    <div>
      <h1>방문 통계</h1>
      <p className="admin-gallery-lead">
        공개 홈페이지 방문(UV/PV)과 직원(관리자) 페이지뷰를 집계합니다.
      </p>
      <VisitStatsPanel />
    </div>
  );
}