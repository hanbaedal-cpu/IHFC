"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { formatPhone } from "@/lib/utils";

type Leader = {
  _id: string;
  name: string;
  phone: string;
  company?: string;
  memo?: string;
  active?: boolean;
};

type Form = {
  name: string;
  phone: string;
  company: string;
  memo: string;
  active: boolean;
};

const empty: Form = {
  name: "",
  phone: "",
  company: "",
  memo: "",
  active: true,
};

export default function LeaderRegisterPage() {
  const [items, setItems] = useState<Leader[]>([]);
  const [form, setForm] = useState<Form>(empty);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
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
      active: item.active ?? true,
    });
    notify("");
    setModalOpen(true);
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
                <label>메모</label>
                <textarea
                  rows={2}
                  value={form.memo}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, memo: e.target.value }))
                  }
                />
              </div>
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
          <p className="admin-gallery-lead">
            문자(SMS/MMS)를 받을 상조팀장을 등록합니다. 오른쪽 위 「신규등록」을
            눌러 추가하고, 등록한 분들은 「상조팀장 리스트」에서 선택·전체
            발송할 수 있습니다.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          신규등록
        </button>
      </div>

      {!modalOpen && message && (
        <div className={`msg ${error ? "err" : "ok"}`}>{message}</div>
      )}

      <div className="panel">
        <h3 style={{ marginTop: 0 }}>등록 목록 ({items.length})</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>이름</th>
                <th>연락처</th>
                <th>소속</th>
                <th>메모</th>
                <th>상태</th>
                <th>처리</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={6}>등록된 상조팀장이 없습니다.</td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item._id}>
                    <td>{item.name}</td>
                    <td>{formatPhone(item.phone)}</td>
                    <td>{item.company || "-"}</td>
                    <td style={{ whiteSpace: "normal", maxWidth: 260 }}>
                      {item.memo || "-"}
                    </td>
                    <td>{item.active === false ? "사용 안 함" : "사용"}</td>
                    <td>
                      <div className="inline-actions">
                        <button
                          className="btn btn-ghost"
                          type="button"
                          onClick={() => edit(item)}
                        >
                          수정
                        </button>
                        <button
                          className="btn btn-ghost"
                          type="button"
                          onClick={() => remove(item)}
                        >
                          삭제
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
