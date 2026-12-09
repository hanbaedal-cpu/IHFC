"use client";

import { useEffect, useState } from "react";

type Day = {
  date: string;
  label: string;
  uv: number;
  pv: number;
  staffPv: number;
  adminPv?: number;
  ceoPv?: number;
  supervisorPv?: number;
};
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

export function VisitStatsPanel() {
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

  const maxTotal = Math.max(
    1,
    ...(data?.daily.map(
      (d) =>
        d.uv +
        (d.adminPv ?? 0) +
        (d.ceoPv ?? 0) +
        (d.supervisorPv ?? 0)
    ) ?? [1])
  );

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
  <>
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
            <div className="visit-trend-head">
              <h3 className="visit-trend-title">최근 30일 추이</h3>
              <ul className="visit-trend-legend" aria-label="방문자 구분 범례">
                <li>
                  <span className="legend-dot seg-guest" aria-hidden="true" />
                  공개(게스트)
                </li>
                <li>
                  <span className="legend-dot seg-admin" aria-hidden="true" />
                  관리자·업체
                </li>
                <li>
                  <span className="legend-dot seg-ceo" aria-hidden="true" />
                  경영자
                </li>
                <li>
                  <span className="legend-dot seg-supervisor" aria-hidden="true" />
                  슈퍼바이저
                </li>
              </ul>
            </div>
            <div className="visit-trend">
              {data.daily.map((day) => {
                const adminPv = day.adminPv ?? 0;
                const ceoPv = day.ceoPv ?? 0;
                const supervisorPv = day.supervisorPv ?? 0;
                return (
                  <div key={day.date} className="visit-trend-row">
                    <span className="visit-trend-date">{day.label}</span>
                    <div className="visit-trend-bar">
                      {day.uv > 0 && (
                        <span
                          className="seg-guest"
                          style={{ width: `${(day.uv / maxTotal) * 100}%` }}
                          title={`공개(게스트) UV ${day.uv.toLocaleString()}`}
                        />
                      )}
                      {adminPv > 0 && (
                        <span
                          className="seg-admin"
                          style={{ width: `${(adminPv / maxTotal) * 100}%` }}
                          title={`관리자·업체 ${adminPv.toLocaleString()}`}
                        />
                      )}
                      {ceoPv > 0 && (
                        <span
                          className="seg-ceo"
                          style={{ width: `${(ceoPv / maxTotal) * 100}%` }}
                          title={`경영자 ${ceoPv.toLocaleString()}`}
                        />
                      )}
                      {supervisorPv > 0 && (
                        <span
                          className="seg-supervisor"
                          style={{ width: `${(supervisorPv / maxTotal) * 100}%` }}
                          title={`슈퍼바이저 ${supervisorPv.toLocaleString()}`}
                        />
                      )}
                    </div>
                    <span className="visit-trend-nums">
                      {day.uv.toLocaleString()} · {day.pv.toLocaleString()}/
                      {day.staffPv.toLocaleString()}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}
  </>
  );
}