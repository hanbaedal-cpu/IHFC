"use client";

import { useEffect, useState } from "react";

type Day = { date: string; label: string; uv: number; pv: number; staffPv: number };
type Summary = {
  totals: {
    todayUV: number;
    todayPV: number;
    days7UV: number;
    days30UV: number;
    allPV: number;
    allUV: number;
    staffAll: number;
  };
  daily: Day[];
};

export default function VisitStatsPage() {
  const [data, setData] = useState<Summary | null>(null);
  const [error, setError] = useState("");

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

  const maxPv = Math.max(1, ...(data?.daily.map((d) => d.pv) ?? [1]));

  const cards = data
    ? [
        { label: "오늘 공개 방문자(UV)", value: data.totals.todayUV },
        { label: "오늘 공개 페이지뷰(PV)", value: data.totals.todayPV },
        { label: "최근 7일 공개 방문자", value: data.totals.days7UV },
        { label: "최근 30일 공개 방문자", value: data.totals.days30UV },
        { label: "누적 페이지뷰(PV)", value: data.totals.allPV },
        { label: "누적 공개 방문자(UV)", value: data.totals.allUV },
        { label: "누적 직원 페이지뷰", value: data.totals.staffAll },
      ]
    : [];

  return (
    <div>
      <h1>방문 통계</h1>

      {error && <div className="msg err">{error}</div>}
      {!data && !error && <p className="admin-gallery-lead">불러오는 중…</p>}

      {data && (
        <>
          <div className="visit-kpis">
            {cards.map((card) => (
              <article className="visit-kpi" key={card.label}>
                <span>{card.label}</span>
                <strong>{card.value.toLocaleString()}</strong>
              </article>
            ))}
          </div>

          <section>
            <h3 className="visit-trend-title">최근 30일 추이</h3>
            <div className="visit-trend">
              {data.daily.map((day) => (
                <div key={day.date} className="visit-trend-row">
                  <span className="visit-trend-date">{day.label}</span>
                  <div className="visit-trend-bar">
                    <span
                      className="seg-uv"
                      style={{ width: `${(day.uv / maxPv) * 100}%` }}
                    />
                    <span
                      className="seg-staff"
                      style={{
                        width: `${(day.staffPv / maxPv) * 100}%`,
                        marginLeft: `${(day.uv / maxPv) * 100}%`,
                      }}
                    />
                  </div>
                  <span className="visit-trend-nums">
                    {day.uv.toLocaleString()} · {day.pv.toLocaleString()}/
                    {day.staffPv.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
