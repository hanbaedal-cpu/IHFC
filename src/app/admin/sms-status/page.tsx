"use client";

import { useEffect, useMemo, useState } from "react";
import { formatPhone } from "@/lib/utils";
import { formatKstDateTime } from "@/lib/time";
import {
  matchesSmsReceiveFilter,
  type SmsReceiveFilter,
  type SmsReceiveStatus,
} from "@/lib/ad-consent";
import Pagination from "@/components/admin/Pagination";

const PAGE_SIZE = 10;

type Item = {
  _id: string;
  name: string;
  phone: string;
  company?: string;
  adConsent: boolean | null;
  adConsentAt?: string | null;
  adConsentRequestedAt?: string | null;
  smsBlocked?: boolean;
  smsBlockedAt?: string | null;
  smsBlockedSource?: string;
  status: SmsReceiveStatus;
  statusLabel: string;
};

type Summary = {
  total: number;
  pending: number;
  agreed: number;
  declined: number;
  blocked: number;
  notAgreed: number;
};

const FILTERS: { value: SmsReceiveFilter; label: string }[] = [
  { value: "all", label: "전체" },
  { value: "agreed", label: "동의" },
  { value: "pending", label: "미확인" },
  { value: "declined", label: "거부" },
  { value: "blocked", label: "수신차단" },
];

export default function SmsStatusPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [summary, setSummary] = useState<Summary>({
    total: 0,
    pending: 0,
    agreed: 0,
    declined: 0,
    blocked: 0,
    notAgreed: 0,
  });
  const [filter, setFilter] = useState<SmsReceiveFilter>("all");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [selectedNo, setSelectedNo] = useState(1);
  const [syncing, setSyncing] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  function notify(text: string, isError = false) {
    setMessage(text);
    setError(isError);
  }

  async function load() {
    try {
      const res = await fetch("/api/ad-consent", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        notify(data?.error || "목록을 불러오지 못했습니다.", true);
        return;
      }
      setItems(data.items || []);
      setSummary(
        data.summary || {
          total: 0,
          pending: 0,
          agreed: 0,
          declined: 0,
          blocked: 0,
          notAgreed: 0,
        }
      );
    } catch {
      notify("목록을 불러오지 못했습니다.", true);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const keyword = query.trim().toLowerCase();
  const keywordDigits = keyword.replace(/\D/g, "");

  const visible = useMemo(() => {
    return items.filter((item) => {
      if (
        !matchesSmsReceiveFilter(
          { adConsent: item.adConsent, smsBlocked: item.smsBlocked },
          filter
        )
      ) {
        return false;
      }
      if (!keyword) return true;
      return (
        item.name.toLowerCase().includes(keyword) ||
        (item.company || "").toLowerCase().includes(keyword) ||
        (keywordDigits.length >= 3 && item.phone.includes(keywordDigits))
      );
    });
  }, [items, filter, keyword, keywordDigits]);

  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const firstRowNo = (safePage - 1) * PAGE_SIZE + 1;
  const pageItems = visible.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );
  const selectedRow =
    selectedNo >= firstRowNo && selectedNo < firstRowNo + pageItems.length
      ? selectedNo
      : firstRowNo;

  useEffect(() => {
    setPage(1);
    setSelectedNo(1);
  }, [filter, query]);

  async function syncBlocks() {
    setSyncing(true);
    notify("");
    try {
      const res = await fetch("/api/ad-consent/sync-blocks", { method: "POST" });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        notify(data?.error || "동기화에 실패했습니다.", true);
        return;
      }
      notify(data?.message || "수신차단 목록을 동기화했습니다.");
      await load();
    } catch {
      notify("동기화 중 오류가 발생했습니다.", true);
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div>
      <h1>문자 수신 현황</h1>
      <p style={{ marginTop: "-0.4rem", color: "#5b6470", fontSize: "0.95rem" }}>
        동의·미확인·거부·수신차단 현황을 확인합니다. 동의 요청은 「동의 요청
        발송」메뉴에서, 광고 문자는 「SMS, MMS 발송」에서 처리합니다.
      </p>

      {message && (
        <div className={error ? "msg err" : "msg ok"}>{message}</div>
      )}

      <div className="consent-admin-summary" style={{ gridTemplateColumns: "repeat(5, minmax(0, 1fr))" }}>
        <div>
          <span>전체</span>
          <strong>{summary.total}</strong>
        </div>
        <div>
          <span>동의</span>
          <strong>{summary.agreed}</strong>
        </div>
        <div>
          <span>미확인</span>
          <strong>{summary.pending}</strong>
        </div>
        <div>
          <span>거부</span>
          <strong>{summary.declined}</strong>
        </div>
        <div>
          <span>수신차단</span>
          <strong>{summary.blocked}</strong>
        </div>
      </div>

      <div className="consent-admin-toolbar">
        <div className="consent-admin-filters">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              className={`consent-filter-btn${filter === f.value ? " is-on" : ""}`}
              onClick={() => setFilter(f.value)}
            >
              {f.label}
              {f.value === "agreed"
                ? ` (${summary.agreed})`
                : f.value === "pending"
                  ? ` (${summary.pending})`
                  : f.value === "declined"
                    ? ` (${summary.declined})`
                    : f.value === "blocked"
                      ? ` (${summary.blocked})`
                      : ` (${summary.total})`}
            </button>
          ))}
        </div>
        <input
          type="search"
          placeholder="이름·회사·연락처 검색"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={{ minWidth: "12rem" }}
        />
        <button
          type="button"
          className="btn btn-primary"
          disabled={syncing}
          onClick={syncBlocks}
        >
          {syncing ? "동기화 중…" : "솔라피 수신차단 동기화"}
        </button>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th style={{ width: "3.5rem" }}>No</th>
              <th>이름</th>
              <th>연락처</th>
              <th>회사</th>
              <th>수신 상태</th>
              <th>요청일시</th>
              <th>응답/차단일시</th>
            </tr>
          </thead>
          <tbody>
            {pageItems.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: "center", color: "#6b7280" }}>
                  조건에 맞는 대상이 없습니다.
                </td>
              </tr>
            ) : (
              pageItems.map((item, idx) => {
                const rowNo = firstRowNo + idx;
                const when =
                  item.status === "blocked"
                    ? item.smsBlockedAt
                    : item.adConsentAt;
                return (
                  <tr
                    key={item._id}
                    className={rowNo === selectedRow ? "is-selected" : undefined}
                    onClick={() => setSelectedNo(rowNo)}
                  >
                    <td>{rowNo}</td>
                    <td>{item.name}</td>
                    <td>{formatPhone(item.phone)}</td>
                    <td>{item.company || "-"}</td>
                    <td>
                      <span
                        className={`consent-status consent-status--${item.status}`}
                      >
                        {item.statusLabel}
                      </span>
                    </td>
                    <td>
                      {item.adConsentRequestedAt
                        ? formatKstDateTime(item.adConsentRequestedAt)
                        : "-"}
                    </td>
                    <td>{when ? formatKstDateTime(when) : "-"}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <Pagination
        page={safePage}
        totalItems={visible.length}
        pageSize={PAGE_SIZE}
        selected={selectedRow}
        onPageChange={(p) => {
          setPage(p);
          setSelectedNo((p - 1) * PAGE_SIZE + 1);
        }}
        onSelect={(n) => {
          setSelectedNo(n);
          setPage(Math.ceil(n / PAGE_SIZE));
        }}
      />
    </div>
  );
}
