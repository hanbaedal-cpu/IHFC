"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ROOM_OPTIONS } from "@/lib/rooms";

type SettlementItem = {
  id: string;
  serialNo: string;
  deceasedName: string;
  roomShort: string;
  roomName: string;
  farewellAt: string;
  farewellDate: string;
  yearMonth: string;
  hallAmount: number;
  restaurantAmount: number;
  storeAmount: number;
  subtotal: number;
  discount: number;
  totalAmount: number;
  cardAmount: number;
  cashAmount: number;
};

type Totals = {
  count: number;
  hallAmount: number;
  restaurantAmount: number;
  storeAmount: number;
  subtotal: number;
  discount: number;
  totalAmount: number;
  cardAmount: number;
  cashAmount: number;
};

type ByRoom = {
  roomName: string;
  count: number;
  hallAmount: number;
  restaurantAmount: number;
  storeAmount: number;
  totalAmount: number;
};

type Mode = "month" | "room" | "period";

function money(n: number) {
  return n.toLocaleString("ko-KR");
}

function currentYearMonth() {
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(now);
  const y = parts.find((p) => p.type === "year")?.value || "2026";
  const m = parts.find((p) => p.type === "month")?.value || "01";
  return `${y}-${m}`;
}

export default function SettlementsPage() {
  const [mode, setMode] = useState<Mode>("month");
  const [month, setMonth] = useState(currentYearMonth);
  const [room, setRoom] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [q, setQ] = useState("");
  const [items, setItems] = useState<SettlementItem[]>([]);
  const [totals, setTotals] = useState<Totals | null>(null);
  const [byRoom, setByRoom] = useState<ByRoom[]>([]);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    if ((mode === "month" || mode === "room") && month) {
      params.set("month", month);
    }
    if (mode === "period") {
      if (from) params.set("from", from);
      if (to) params.set("to", to);
    }
    if ((mode === "room" || mode === "month") && room) {
      params.set("room", room);
    }
    if (mode === "period" && room) params.set("room", room);
    if (q.trim()) params.set("q", q.trim());
    return params.toString();
  }, [mode, month, room, from, to, q]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/settlements?${queryString}`, {
        cache: "no-store",
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setError(body?.error || "정산 내역을 불러오지 못했습니다.");
        setItems([]);
        setTotals(null);
        setByRoom([]);
        return;
      }
      setItems(body.items || []);
      setTotals(body.totals || null);
      setByRoom(body.byRoom || []);
    } catch {
      setError("정산 내역을 불러오지 못했습니다.");
    } finally {
      setLoading(false);
    }
  }, [queryString]);

  useEffect(() => {
    void load();
  }, [load]);

  async function syncFromFunein() {
    setSyncing(true);
    setError("");
    setMessage("");
    try {
      const res = await fetch("/api/settlements/sync?months=6", {
        method: "POST",
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setError(body?.error || "funein 동기화에 실패했습니다.");
        return;
      }
      setMessage((body.notes || []).join(" ") || `${body.upserted}건 동기화`);
      await load();
    } catch {
      setError("funein 동기화에 실패했습니다.");
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div className="settlements-page">
      <div className="admin-gallery-head">
        <div>
          <h1>정산 조회</h1>
          <p className="admin-gallery-lead">
            funein 주문관리 개인 정산(장례식장·식당·매점)을 DB에 저장해 월별·빈소별·기간별로
            조회합니다. 발인일 기준이며, 동기화 시 같은 건은 중복 저장하지 않고 갱신합니다.
          </p>
        </div>
        <button
          type="button"
          className="btn"
          onClick={syncFromFunein}
          disabled={syncing}
        >
          {syncing ? "동기화 중…" : "funein 동기화"}
        </button>
      </div>

      {error && <div className="msg err">{error}</div>}
      {message && <div className="msg ok">{message}</div>}

      <div className="settlement-modes" role="tablist" aria-label="조회 방식">
        {(
          [
            { key: "month", label: "월별" },
            { key: "room", label: "빈소별" },
            { key: "period", label: "기간별" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={mode === tab.key}
            className={`seg-btn${mode === tab.key ? " is-on" : ""}`}
            onClick={() => setMode(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <form
        className="settlement-filters"
        onSubmit={(e) => {
          e.preventDefault();
          void load();
        }}
      >
        {(mode === "month" || mode === "room") && (
          <label>
            월
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
            />
          </label>
        )}
        {(mode === "room" || mode === "month" || mode === "period") && (
          <label>
            빈소
            <select value={room} onChange={(e) => setRoom(e.target.value)}>
              <option value="">전체</option>
              {ROOM_OPTIONS.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        )}
        {mode === "period" && (
          <>
            <label>
              시작일
              <input
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
            </label>
            <label>
              종료일
              <input
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
              />
            </label>
          </>
        )}
        <label>
          고인명
          <input
            type="search"
            value={q}
            placeholder="고인명 검색"
            onChange={(e) => setQ(e.target.value)}
          />
        </label>
        <button type="submit" className="btn" disabled={loading}>
          조회
        </button>
      </form>

      {totals && (
        <div className="visit-kpis settlement-kpis">
          <article className="visit-kpi">
            <span>건수</span>
            <strong>{totals.count.toLocaleString()}</strong>
          </article>
          <article className="visit-kpi">
            <span>장례식장</span>
            <strong>{money(totals.hallAmount)}</strong>
          </article>
          <article className="visit-kpi">
            <span>식당</span>
            <strong>{money(totals.restaurantAmount)}</strong>
          </article>
          <article className="visit-kpi">
            <span>매점</span>
            <strong>{money(totals.storeAmount)}</strong>
          </article>
          <article className="visit-kpi">
            <span>총 사용금액</span>
            <strong>{money(totals.totalAmount)}</strong>
          </article>
        </div>
      )}

      {mode === "room" && byRoom.length > 0 && (
        <section className="settlement-room-summary">
          <h3>빈소별 합계</h3>
          <div className="settlement-table-wrap">
            <table className="settlement-table">
              <thead>
                <tr>
                  <th>빈소</th>
                  <th>건수</th>
                  <th>장례식장</th>
                  <th>식당</th>
                  <th>매점</th>
                  <th>합계</th>
                </tr>
              </thead>
              <tbody>
                {byRoom.map((row) => (
                  <tr key={row.roomName}>
                    <td>{row.roomName}</td>
                    <td>{row.count}</td>
                    <td>{money(row.hallAmount)}</td>
                    <td>{money(row.restaurantAmount)}</td>
                    <td>{money(row.storeAmount)}</td>
                    <td>{money(row.totalAmount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section>
        <h3>개인 정산 내역</h3>
        {loading && <p className="admin-gallery-lead">불러오는 중…</p>}
        {!loading && items.length === 0 && (
          <p className="admin-gallery-lead">
            조회 결과가 없습니다. 상단의 「funein 동기화」로 먼저 저장해 주세요.
          </p>
        )}
        {items.length > 0 && (
          <div className="settlement-table-wrap">
            <table className="settlement-table">
              <thead>
                <tr>
                  <th>발인</th>
                  <th>일련번호</th>
                  <th>고인</th>
                  <th>호실</th>
                  <th>장례식장</th>
                  <th>식당</th>
                  <th>매점</th>
                  <th>소계</th>
                  <th>할인</th>
                  <th>총계</th>
                  <th>카드</th>
                  <th>현금</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <td>{item.farewellDate}</td>
                    <td>{item.serialNo || "-"}</td>
                    <td>{item.deceasedName}</td>
                    <td>{item.roomShort}</td>
                    <td>{money(item.hallAmount)}</td>
                    <td>{money(item.restaurantAmount)}</td>
                    <td>{money(item.storeAmount)}</td>
                    <td>{money(item.subtotal)}</td>
                    <td>{money(item.discount)}</td>
                    <td>{money(item.totalAmount)}</td>
                    <td>{money(item.cardAmount)}</td>
                    <td>{money(item.cashAmount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
