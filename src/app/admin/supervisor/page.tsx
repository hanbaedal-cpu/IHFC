"use client";

import { useEffect, useState } from "react";

type Recent = {
  _id: string;
  path: string;
  visitorType?: string;
  username?: string;
  createdAt: string;
};

type Summary = {
  totals: { today: number; days7: number; days30: number; all: number };
  byType: { guest: number; admin: number; host: number; anonymous: number };
  daily: { date: string; count: number }[];
  topPaths: { path: string; count: number }[];
  recent: Recent[];
};

const TYPE_LABEL: Record<string, string> = {
  guest: "일반 방문",
  admin: "관리자",
  host: "상주",
  anonymous: "기타",
};

const PAGE_SIZE = 10;

function formatWhen(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

export default function VisitStatsPage() {
  const [data, setData] = useState<Summary | null>(null);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    fetch("/api/visits/summary", { cache: "no-store" })
      .then(async (res) => {
        const body = await res.json().catch(() => null);
        if (!res.ok) {
          setError(body?.error || "방문 통계를 불러오지 못했습니다.");
          return;
        }
        setData(body);
      })
      .catch(() => setError("방문 통계를 불러오지 못했습니다."));
  }, []);

  const maxDaily = Math.max(1, ...(data?.daily.map((d) => d.count) ?? [1]));
  const recent = data?.recent ?? [];
  const totalPages = Math.max(1, Math.ceil(recent.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const rows = recent.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  return (
    <div>
      <h1>방문 통계</h1>
      <p className="admin-gallery-lead">
        홈페이지 방문 기록입니다. 오늘·최근 7일·최근 30일은 한국 시간 기준이고,
        관리자 화면 이동도 방문으로 집계됩니다.
      </p>

      {error && <div className="msg err">{error}</div>}
      {!data && !error && <p className="admin-gallery-lead">불러오는 중…</p>}

      {data && (
        <>
          <div className="visit-cards">
            <article className="panel visit-card">
              <span>오늘</span>
              <strong>{data.totals.today.toLocaleString()}</strong>
            </article>
            <article className="panel visit-card">
              <span>최근 7일</span>
              <strong>{data.totals.days7.toLocaleString()}</strong>
            </article>
            <article className="panel visit-card">
              <span>최근 30일</span>
              <strong>{data.totals.days30.toLocaleString()}</strong>
            </article>
            <article className="panel visit-card">
              <span>전체</span>
              <strong>{data.totals.all.toLocaleString()}</strong>
            </article>
          </div>

          <div className="visit-split">
            <section className="panel">
              <h3 style={{ marginTop: 0 }}>최근 30일 구분</h3>
              <table className="leader-table">
                <tbody>
                  {(
                    [
                      ["guest", data.byType.guest],
                      ["admin", data.byType.admin],
                      ["host", data.byType.host],
                      ["anonymous", data.byType.anonymous],
                    ] as const
                  ).map(([key, count]) => (
                    <tr key={key}>
                      <th>{TYPE_LABEL[key]}</th>
                      <td>{count.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section className="panel">
              <h3 style={{ marginTop: 0 }}>많이 본 페이지 (최근 30일)</h3>
              <div className="table-wrap">
                <table className="leader-table">
                  <thead>
                    <tr>
                      <th>경로</th>
                      <th>횟수</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.topPaths.length === 0 ? (
                      <tr>
                        <td colSpan={2}>기록이 없습니다.</td>
                      </tr>
                    ) : (
                      data.topPaths.map((item) => (
                        <tr key={item.path}>
                          <td>{item.path}</td>
                          <td>{item.count.toLocaleString()}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          <section className="panel">
            <h3 style={{ marginTop: 0 }}>일별 방문 (최근 30일)</h3>
            <div className="visit-bars" aria-label="일별 방문 막대">
              {data.daily.map((day) => (
                <div key={day.date} className="visit-bar" title={`${day.date} ${day.count}회`}>
                  <span
                    style={{ height: `${Math.max(4, (day.count / maxDaily) * 100)}%` }}
                  />
                </div>
              ))}
            </div>
            <p className="admin-gallery-lead" style={{ marginBottom: 0 }}>
              {data.daily[0]?.date} ~ {data.daily[data.daily.length - 1]?.date}
            </p>
          </section>

          <section className="panel">
            <h3 style={{ marginTop: 0 }}>최근 방문 ({recent.length})</h3>
            <div className="table-wrap">
              <table className="leader-table">
                <thead>
                  <tr>
                    <th>시각</th>
                    <th>구분</th>
                    <th>경로</th>
                    <th>계정</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.length === 0 ? (
                    <tr>
                      <td colSpan={4}>최근 30일 방문 기록이 없습니다.</td>
                    </tr>
                  ) : (
                    rows.map((item) => (
                      <tr key={item._id}>
                        <td>{formatWhen(item.createdAt)}</td>
                        <td>{TYPE_LABEL[item.visitorType || ""] || item.visitorType || "-"}</td>
                        <td>{item.path}</td>
                        <td>{item.username || "-"}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {totalPages > 1 && (
              <div className="inline-actions" style={{ marginTop: "0.8rem" }}>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={current === 1}
                  onClick={() => setPage(current - 1)}
                >
                  이전
                </button>
                <span>
                  {current} / {totalPages}
                </span>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={current === totalPages}
                  onClick={() => setPage(current + 1)}
                >
                  다음
                </button>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
