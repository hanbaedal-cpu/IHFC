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
  { value: "not_agreed", label: "미동의(미확인+거부)" },
  { value: "pending", label: "미확인만" },
  { value: "declined", label: "거부만" },
  { value: "agreed", label: "동의" },
  { value: "all", label: "전체(차단 제외)" },
];

export default function ConsentRequestPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [summary, setSummary] = useState<Summary>({
    total: 0,
    pending: 0,
    agreed: 0,
    declined: 0,
    blocked: 0,
    notAgreed: 0,
  });
  const [filter, setFilter] = useState<SmsReceiveFilter>("not_agreed");
  const [selected, setSelected] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [selectedNo, setSelectedNo] = useState(1);
  const [sending, setSending] = useState(false);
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

  // 발송 화면: 수신차단은 목록에서 제외
  const visible = useMemo(() => {
    return items.filter((item) => {
      if (item.smsBlocked) return false;
      if (
        !matchesSmsReceiveFilter(
          { adConsent: item.adConsent, smsBlocked: false },
          filter === "all" ? "all" : filter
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

  const pageIds = pageItems.map((i) => i._id);
  const allPageSelected =
    pageIds.length > 0 && pageIds.every((id) => selected.includes(id));

  function toggleOne(id: string) {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function togglePage() {
    if (allPageSelected) {
      setSelected((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelected((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  }

  async function sendToIds(ids: string[], label: string) {
    if (!ids.length) {
      notify("발송할 대상을 선택해 주세요.", true);
      return;
    }
    if (
      !confirm(
        `${label}에게 광고 수신 동의 요청 문자를 발송할까요?\n개인별 동의 링크가 포함됩니다.`
      )
    ) {
      return;
    }

    setSending(true);
    notify("");
    try {
      const res = await fetch("/api/ad-consent/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target: "selected",
          leaderIds: ids,
          filter,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        notify(data?.error || "발송에 실패했습니다.", true);
        return;
      }
      notify(data?.message || "발송했습니다.", !!data?.failCount);
      setSelected([]);
      await load();
    } catch {
      notify("발송 중 오류가 발생했습니다.", true);
    } finally {
      setSending(false);
    }
  }

  return (
    <div>
      <h1>동의 요청 발송</h1>
      <p style={{ marginTop: "-0.4rem", color: "#5b6470", fontSize: "0.95rem" }}>
        미확인·거부 대상에게 동의 요청 문자(개인 링크)를 보냅니다. 수신차단
        번호는 제외됩니다. 현황 확인은 「문자 수신 현황」메뉴를 이용하세요.
      </p>

      {message && (
        <div className={error ? "msg err" : "msg ok"}>{message}</div>
      )}

      <div className="consent-admin-summary">
        <div>
          <span>미확인</span>
          <strong>{summary.pending}</strong>
        </div>
        <div>
          <span>거부</span>
          <strong>{summary.declined}</strong>
        </div>
        <div>
          <span>미동의 합계</span>
          <strong>{summary.notAgreed}</strong>
        </div>
        <div>
          <span>수신차단(제외)</span>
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
      </div>

      <div className="consent-admin-actions">
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => setSelected(visible.map((i) => i._id))}
          disabled={!visible.length}
        >
          현재 목록 전체 선택 ({visible.length})
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => setSelected([])}
          disabled={!selected.length}
        >
          선택 해제
        </button>
        <button
          type="button"
          className="btn btn-primary"
          disabled={sending || !selected.length}
          onClick={() => sendToIds(selected, `선택한 ${selected.length}명`)}
        >
          {sending ? "발송 중…" : `선택 대상 발송 (${selected.length})`}
        </button>
        <button
          type="button"
          className="btn btn-primary"
          disabled={sending || !visible.length || filter === "agreed"}
          onClick={() =>
            sendToIds(
              visible.map((i) => i._id),
              `현재 목록 ${visible.length}명`
            )
          }
        >
          {sending ? "발송 중…" : `현재 목록 일괄 발송 (${visible.length})`}
        </button>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th style={{ width: "2.5rem" }}>
                <input
                  type="checkbox"
                  checked={allPageSelected}
                  onChange={togglePage}
                  aria-label="현재 페이지 선택"
                />
              </th>
              <th style={{ width: "3.5rem" }}>No</th>
              <th>이름</th>
              <th>연락처</th>
              <th>회사</th>
              <th>수신 동의</th>
              <th>최근 요청</th>
              <th>응답</th>
            </tr>
          </thead>
          <tbody>
            {pageItems.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ textAlign: "center", color: "#6b7280" }}>
                  조건에 맞는 대상이 없습니다.
                </td>
              </tr>
            ) : (
              pageItems.map((item, idx) => {
                const rowNo = firstRowNo + idx;
                return (
                  <tr
                    key={item._id}
                    className={rowNo === selectedRow ? "is-selected" : undefined}
                    onClick={() => setSelectedNo(rowNo)}
                  >
                    <td onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={selected.includes(item._id)}
                        onChange={() => toggleOne(item._id)}
                        aria-label={`${item.name} 선택`}
                      />
                    </td>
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
                    <td>
                      {item.adConsentAt
                        ? formatKstDateTime(item.adConsentAt)
                        : "-"}
                    </td>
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
