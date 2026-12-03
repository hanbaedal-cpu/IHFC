"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { formatPhone } from "@/lib/utils";
import LeaderImportModal from "@/components/admin/LeaderImportModal";
import Pagination from "@/components/admin/Pagination";

/** 엑셀 일괄 등록 버튼 표시 여부 (최초 명단 등록 후 숨김. 필요하면 true 로) */
const SHOW_EXCEL_IMPORT = false;
const PAGE_SIZE = 10;

type Leader = {
  _id: string;
  name: string;
  phone: string;
  company?: string;
  memo?: string;
  reference?: string;
  duplicate?: boolean;
  nameConflict?: boolean;
  nameMissing?: boolean;
  active?: boolean;
};

type Form = {
  name: string;
  phone: string;
  company: string;
  memo: string;
  reference: string;
  duplicate: boolean;
  active: boolean;
};

const empty: Form = {
  name: "",
  phone: "",
  company: "",
  memo: "",
  reference: "",
  duplicate: false,
  active: true,
};

export default function LeaderRegisterPage() {
  const [items, setItems] = useState<Leader[]>([]);
  const [form, setForm] = useState<Form>(empty);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [selectedNo, setSelectedNo] = useState(1);
  const [query, setQuery] = useState("");
  const [dupOnly, setDupOnly] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  function notify(text: string, isError = false) {
    setMessage(text);
    setError(isError);
  }

  async function load() {
    try {
      const res = await fetch("/api/funeral-leaders", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        notify(data?.error || "목록을 불러오지 못했습니다.", true);
        return;
      }
      setItems(data.items || []);
    } catch {
      notify("목록을 불러오지 못했습니다.", true);
    }
  }

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!modalOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && !saving) closeModal();
    }
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modalOpen, saving]);

  function closeModal() {
    setModalOpen(false);
    setForm(empty);
    setEditingId(null);
  }

  function openCreate() {
    setForm(empty);
    setEditingId(null);
    notify("");
    setModalOpen(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    notify("");
    try {
      const res = await fetch("/api/funeral-leaders", {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingId ? { id: editingId, ...form } : form),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        notify(
          res.status === 401
            ? "로그인이 만료되었습니다. 다시 로그인해 주세요."
            : data?.error || "저장에 실패했습니다.",
          true,
        );
        return;
      }
      const wasEditing = !!editingId;
      closeModal();
      notify(wasEditing ? "수정되었습니다." : "상조팀장이 등록되었습니다.");
      await load();
    } catch {
      notify(
        "저장 중 오류가 발생했습니다. 네트워크 상태를 확인해 주세요.",
        true,
      );
    } finally {
      setSaving(false);
    }
  }

  async function remove(item: Leader) {
    if (!confirm(`'${item.name}' 상조팀장을 삭제할까요?`)) return;
    try {
      const res = await fetch(`/api/funeral-leaders?id=${item._id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        notify(data?.error || "삭제에 실패했습니다.", true);
        return;
      }
      notify("삭제되었습니다.");
      await load();
    } catch {
      notify("삭제 중 오류가 발생했습니다.", true);
    }
  }

  function edit(item: Leader) {
    setEditingId(item._id);
    setForm({
      name: item.name,
      phone: formatPhone(item.phone),
      company: item.company || "",
      memo: item.memo || "",
      reference: item.reference || "",
      duplicate: item.duplicate ?? false,
      active: item.active ?? true,
    });
    notify("");
    setModalOpen(true);
  }

  const keyword = query.trim().toLowerCase();
  const keywordDigits = keyword.replace(/\D/g, "");
  const visible = items.filter((item) => {
    if (dupOnly && !item.duplicate) return false;
    if (!keyword) return true;
    return (
      item.name.toLowerCase().includes(keyword) ||
      (item.company || "").toLowerCase().includes(keyword) ||
      (item.reference || "").toLowerCase().includes(keyword) ||
      (keywordDigits.length >= 3 && item.phone.includes(keywordDigits))
    );
  });
  const dupCount = items.filter((i) => i.duplicate).length;
  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const firstRowNo = (safePage - 1) * PAGE_SIZE + 1;
  const pageItems = visible.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );
  // 선택된 리스트 번호: 현재 페이지 범위를 벗어나면 첫 번호로 보정
  const selectedRow =
    selectedNo >= firstRowNo && selectedNo < firstRowNo + pageItems.length
      ? selectedNo
      : firstRowNo;

  /** ‹ › « » 로 페이지 이동 — 그 페이지의 첫 번호가 선택됨 */
  function goPage(next: number) {
    setPage(next);
    setSelectedNo((next - 1) * PAGE_SIZE + 1);
  }

  /** 검색/필터가 바뀌면 처음으로 */
  function resetPaging() {
    setPage(1);
    setSelectedNo(1);
  }

  const modal = modalOpen
    ? createPortal(
        <div
          className="admin-gallery-modal-backdrop"
          role="presentation"
          onClick={() => {
            if (!saving) closeModal();
          }}
        >
          <div
            className="admin-gallery-modal"
            role="dialog"
            aria-modal="true"
            aria-label={editingId ? "상조팀장 수정" : "새 상조팀장"}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-gallery-modal-title">
              <h2>{editingId ? "상조팀장 수정" : "새 상조팀장"}</h2>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={saving}
                onClick={closeModal}
              >
                닫기
              </button>
            </div>
            <form onSubmit={save}>
              {message && (
                <div className={`msg ${error ? "err" : "ok"}`}>{message}</div>
              )}
              <div className="field">
                <label>이름</label>
                <input
                  value={form.name}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, name: e.target.value }))
                  }
                  required
                />
              </div>
              <div className="field">
                <label>연락처</label>
                <input
                  value={form.phone}
                  inputMode="tel"
                  placeholder="010-1234-5678"
                  onChange={(e) =>
                    setForm((f) => ({ ...f, phone: e.target.value }))
                  }
                  required
                />
              </div>
              <div className="field">
                <label>소속 (상조회사)</label>
                <input
                  value={form.company}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, company: e.target.value }))
                  }
                />
              </div>
              <div className="field">
                <label>참고 (이전 소속 등)</label>
                <textarea
                  rows={2}
                  value={form.reference}
                  placeholder="예: 이전: 프리드(25.6월), 보람(25.11월)"
                  onChange={(e) =>
                    setForm((f) => ({ ...f, reference: e.target.value }))
                  }
                />
              </div>
              <div className="field">
                <label>메모</label>
                <textarea
                  rows={2}
                  value={form.memo}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, memo: e.target.value }))
                  }
                />
              </div>
              {editingId && (
                <label className="admin-popup-check">
                  <input
                    type="checkbox"
                    checked={form.duplicate}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, duplicate: e.target.checked }))
                    }
                  />
                  중복 표시 (확인이 끝났다면 해제)
                </label>
              )}
              <label className="admin-popup-check">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, active: e.target.checked }))
                  }
                />
                사용함 (끄면 문자 발송 대상에서 제외)
              </label>
              <div className="inline-actions">
                <button
                  className="btn btn-primary"
                  type="submit"
                  disabled={saving}
                >
                  {saving ? "저장 중…" : editingId ? "수정" : "등록"}
                </button>
                <button
                  className="btn btn-ghost"
                  type="button"
                  disabled={saving}
                  onClick={closeModal}
                >
                  취소
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body,
      )
    : null;

  return (
    <div>
      <div className="admin-gallery-head">
        <div>
          <h1>상조팀장 등록</h1>
        </div>
        <div className="inline-actions">
          {SHOW_EXCEL_IMPORT && (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                notify("");
                setImportOpen(true);
              }}
            >
              엑셀 등록
            </button>
          )}
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            신규등록
          </button>
        </div>
      </div>

      {!modalOpen && !importOpen && message && (
        <div className={`msg ${error ? "err" : "ok"}`}>{message}</div>
      )}

      {modal}
      {importOpen && (
        <LeaderImportModal
          onClose={() => setImportOpen(false)}
          onDone={async (text) => {
            setImportOpen(false);
            notify(text);
            await load();
          }}
        />
      )}

      <div className="panel">
        {/* 한 줄: 등록 목록 → 중복만 보기 → 검색창 */}
        <div className="leader-filter-row">
          <h3 className="leader-filter-title">
            등록 목록 ({visible.length}
            {visible.length !== items.length ? ` / 전체 ${items.length}` : ""})
          </h3>
          <label className="admin-popup-check leader-filter-check">
            <input
              type="checkbox"
              checked={dupOnly}
              onChange={(e) => {
                setDupOnly(e.target.checked);
                resetPaging();
              }}
            />
            중복만 보기 ({dupCount})
          </label>
          <input
            type="search"
            className="leader-search-input"
            value={query}
            placeholder="이름·상조회사·연락처·참고 검색"
            onChange={(e) => {
              setQuery(e.target.value);
              resetPaging();
            }}
          />
        </div>
        <div className="table-wrap">
          <table className="leader-table">
            <thead>
              <tr>
                <th className="leader-no">번호</th>
                <th>이름</th>
                <th>연락처</th>
                <th>소속(상조회사)</th>
                <th>참고</th>
                <th>메모</th>
                <th>상태</th>
                <th>처리</th>
              </tr>
            </thead>
            <tbody>
              {visible.length === 0 ? (
                <tr>
                  <td colSpan={8}>
                    {items.length === 0
                      ? "등록된 상조팀장이 없습니다."
                      : "조건에 맞는 상조팀장이 없습니다."}
                  </td>
                </tr>
              ) : (
                pageItems.map((item, idx) => {
                  const rowNo = firstRowNo + idx;
                  return (
                  <tr
                    key={item._id}
                    className={rowNo === selectedRow ? "leader-row-selected" : ""}
                    aria-selected={rowNo === selectedRow}
                    onClick={() => setSelectedNo(rowNo)}
                  >
                    <td className="leader-no">{rowNo}</td>
                    <td>
                      {item.name}
                      {item.duplicate && (
                        <span className="leader-badge leader-badge-dup">중복</span>
                      )}
                      {item.nameConflict && (
                        <span className="leader-badge leader-badge-warn">
                          이름 상이
                        </span>
                      )}
                      {item.nameMissing && (
                        <span className="leader-badge leader-badge-warn">
                          이름 확인
                        </span>
                      )}
                    </td>
                    <td>{formatPhone(item.phone)}</td>
                    <td className="leader-cell" title={item.company || ""}>
                      {item.company || "-"}
                    </td>
                    <td className="leader-cell" title={item.reference || ""}>
                      {item.reference || "-"}
                    </td>
                    <td className="leader-cell" title={item.memo || ""}>
                      {item.memo || "-"}
                    </td>
                    <td>{item.active === false ? "사용 안 함" : "사용"}</td>
                    <td>
                      <div className="leader-actions">
                        <button
                          className="btn btn-ghost btn-sm"
                          type="button"
                          onClick={() => edit(item)}
                        >
                          수정
                        </button>
                        <button
                          className="btn btn-ghost btn-sm"
                          type="button"
                          onClick={() => remove(item)}
                        >
                          삭제
                        </button>
                      </div>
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
          onPageChange={goPage}
          onSelect={setSelectedNo}
        />
      </div>
    </div>
  );
}
