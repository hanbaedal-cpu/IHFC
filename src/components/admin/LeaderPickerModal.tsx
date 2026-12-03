"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import Pagination from "@/components/admin/Pagination";
import { formatPhone } from "@/lib/utils";

export type PickerLeader = {
  _id: string;
  name: string;
  phone: string;
  company?: string;
};

type Props = {
  leaders: PickerLeader[];
  onPick: (leader: PickerLeader) => void;
  onClose: () => void;
};

const PAGE_SIZE = 10;

/** 조회 — 상조팀장 선택 모달 (이름, 상조회사, 연락처 / 10줄씩 페이지) */
export default function LeaderPickerModal({ leaders, onPick, onClose }: Props) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    if (!keyword) return leaders;
    const digits = keyword.replace(/\D/g, "");
    return leaders.filter(
      (l) =>
        l.name.toLowerCase().includes(keyword) ||
        (l.company || "").toLowerCase().includes(keyword) ||
        (digits.length >= 3 && l.phone.includes(digits))
    );
  }, [leaders, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const rows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  return createPortal(
    <div
      className="admin-gallery-modal-backdrop"
      role="presentation"
      onClick={onClose}
    >
      <div
        className="admin-gallery-modal"
        style={{ width: "min(40rem, 100%)" }}
        role="dialog"
        aria-modal="true"
        aria-label="상조팀장 조회"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="admin-gallery-modal-title">
          <h2>상조팀장 조회</h2>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
          >
            닫기
          </button>
        </div>

        <input
          type="search"
          autoFocus
          value={query}
          placeholder="이름·상조회사·연락처 검색"
          style={{ width: "100%", marginBottom: "0.75rem" }}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(1);
          }}
        />

        <div className="table-wrap">
          <table className="leader-table">
            <thead>
              <tr>
                <th>이름</th>
                <th>상조회사</th>
                <th>연락처</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={3}>조건에 맞는 상조팀장이 없습니다.</td>
                </tr>
              ) : (
                rows.map((l) => (
                  <tr
                    key={l._id}
                    className="leader-pick-row"
                    tabIndex={0}
                    onClick={() => onPick(l)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") onPick(l);
                    }}
                  >
                    <td>{l.name}</td>
                    <td className="leader-cell" title={l.company || ""}>
                      {l.company || "-"}
                    </td>
                    <td>{formatPhone(l.phone)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <p className="admin-gallery-lead" style={{ margin: "0.6rem 0 0" }}>
          총 {filtered.length.toLocaleString()}명 · 행을 누르면 선택됩니다.
        </p>
        <Pagination
          page={current}
          totalItems={filtered.length}
          pageSize={PAGE_SIZE}
          onChange={setPage}
        />
      </div>
    </div>,
    document.body
  );
}
