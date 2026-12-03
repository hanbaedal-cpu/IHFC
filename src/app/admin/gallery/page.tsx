"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { GalleryImageUpload } from "@/components/admin/GalleryImageUpload";

/** 장례식장 사진 분류 (기존 데이터의 '시설'과 호환) */
const CATEGORIES = [
  "시설",
  "외관·전경",
  "빈소",
  "영정·제단",
  "입관·안치",
  "접객·식당",
  "편의시설",
  "장례용품",
  "오시는 길",
  "행사·소식",
  "기타",
] as const;

const DEFAULT_CATEGORY = CATEGORIES[0];

type Item = {
  _id: string;
  title: string;
  imageUrl: string;
  description?: string;
  category?: string;
  active?: boolean;
  sortOrder?: number;
};

type Form = {
  title: string;
  imageUrl: string;
  description: string;
  category: string;
  active: boolean;
  sortOrder: number;
};

const empty: Form = {
  title: "",
  imageUrl: "",
  description: "",
  category: DEFAULT_CATEGORY,
  active: true,
  sortOrder: 0,
};

export default function AdminGalleryPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [form, setForm] = useState<Form>(empty);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  function notify(text: string, isError = false) {
    setMessage(text);
    setError(isError);
  }

  async function load() {
    try {
      const res = await fetch("/api/gallery", { cache: "no-store" });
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

  function openCreate() {
    setForm(empty);
    setEditingId(null);
    notify("");
    setModalOpen(true);
  }

  function openEdit(item: Item) {
    setEditingId(item._id);
    setForm({
      title: item.title,
      imageUrl: item.imageUrl,
      description: item.description || "",
      category: item.category || DEFAULT_CATEGORY,
      active: item.active ?? true,
      sortOrder: item.sortOrder ?? 0,
    });
    notify("");
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setEditingId(null);
    setForm(empty);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form.imageUrl.trim()) {
      notify("이미지를 먼저 업로드하거나 이미지 URL을 입력해 주세요.", true);
      return;
    }
    setSaving(true);
    notify("");
    try {
      const res = await fetch("/api/gallery", {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingId ? { id: editingId, ...form } : form),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        notify(
          res.status === 401
            ? "로그인이 만료되었습니다. 다시 로그인해 주세요."
            : data?.error || (editingId ? "수정에 실패했습니다." : "등록에 실패했습니다."),
          true
        );
        return;
      }
      const wasEditing = !!editingId;
      closeModal();
      notify(wasEditing ? "수정되었습니다." : "갤러리에 등록되었습니다.");
      await load();
    } catch {
      notify("저장 중 오류가 발생했습니다. 네트워크 상태를 확인해 주세요.", true);
    } finally {
      setSaving(false);
    }
  }

  async function seedHomepageImages() {
    if (!confirm("홈페이지에서 사용하는 이미지(장례식장 안내 표지, 오시는 길 안내지도, 시설 안내 9장)를 갤러리에 등록할까요?"))
      return;
    setSeeding(true);
    notify("");
    try {
      const res = await fetch("/api/gallery/seed-homepage", {
        method: "POST",
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        notify(
          res.status === 401
            ? "로그인이 만료되었습니다. 다시 로그인해 주세요."
            : data?.error || "등록에 실패했습니다.",
          true
        );
        return;
      }
      const s = data.summary;
      const failedTitles = (data.results || [])
        .filter((r: { status: string }) => r.status === "failed")
        .map((r: { title: string }) => r.title)
        .join(", ");
      notify(
        `홈페이지 이미지 등록 완료 — 새로 등록 ${s.registered}건 · 이미 있음 ${s.skipped}건${s.failed ? ` · 실패 ${s.failed}건(${failedTitles})` : ""}`
      );
      await load();
    } catch {
      notify("등록 중 오류가 발생했습니다. 네트워크 상태를 확인해 주세요.", true);
    } finally {
      setSeeding(false);
    }
  }

  async function remove(id: string) {
    if (!confirm("삭제할까요?")) return;
    try {
      const res = await fetch(`/api/gallery?id=${id}`, { method: "DELETE" });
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

  // 기존 데이터에 목록에 없는 분류가 있어도 수정 시 값이 유지되도록 옵션에 포함
  const categoryOptions: string[] = (CATEGORIES as readonly string[]).includes(
    form.category
  )
    ? [...CATEGORIES]
    : [form.category, ...CATEGORIES];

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
            aria-label={editingId ? "사진 수정" : "사진 등록"}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-gallery-modal-title">
              <h2>{editingId ? "사진 수정" : "사진 등록"}</h2>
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
                <label>제목</label>
                <input
                  value={form.title}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, title: e.target.value }))
                  }
                  required
                />
              </div>
              <GalleryImageUpload
                imageUrl={form.imageUrl}
                onUploaded={(url, fileName) => {
                  setForm((f) => ({
                    ...f,
                    imageUrl: url,
                    title:
                      f.title ||
                      decodeURIComponent(fileName.replace(/\.[^.]+$/, "")),
                  }));
                  notify(
                    `이미지가 업로드되었습니다. 「${editingId ? "수정" : "등록"}」을 눌러 갤러리에 저장해 주세요.`
                  );
                }}
              />
              <div className="field">
                <label>이미지 URL (업로드 후 자동 입력)</label>
                <input
                  value={form.imageUrl}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, imageUrl: e.target.value }))
                  }
                  placeholder="/api/gallery/media/…"
                  required
                />
              </div>
              <div className="field">
                <label>설명</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, description: e.target.value }))
                  }
                />
              </div>
              <div className="field">
                <label htmlFor="gallery-category">분류</label>
                <select
                  id="gallery-category"
                  value={form.category}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, category: e.target.value }))
                  }
                >
                  {categoryOptions.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>순서 (작을수록 먼저)</label>
                <input
                  type="number"
                  value={form.sortOrder}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      sortOrder: Number(e.target.value) || 0,
                    }))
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
                사용함 (끄면 공개 갤러리에서 숨김)
              </label>
              <div className="inline-actions">
                <button className="btn btn-primary" type="submit" disabled={saving}>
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
        document.body
      )
    : null;

  return (
    <div>
      <div className="admin-gallery-head">
        <div>
          <h1>갤러리</h1>
          <p className="admin-gallery-lead">
            업로드한 이미지는 MongoDB에 저장됩니다. 「사진 등록」으로 이미지를
            올리고 분류를 선택해 등록하면, 홈페이지관리(CMS)·팝업에서 갤러리
            사진으로 선택할 수 있습니다.
          </p>
        </div>
        <div className="inline-actions">
          <button
            type="button"
            className="btn btn-ghost"
            disabled={seeding}
            onClick={seedHomepageImages}
          >
            {seeding ? "등록 중…" : "홈페이지 이미지 등록"}
          </button>
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            사진 등록
          </button>
        </div>
      </div>

      {!modalOpen && message && (
        <div className={`msg ${error ? "err" : "ok"}`}>{message}</div>
      )}

      {items.length === 0 && (
        <p className="admin-gallery-lead">
          등록된 사진이 없습니다. 오른쪽 위 「사진 등록」을 눌러 추가해 주세요.
        </p>
      )}

      <div className="facility-grid">
        {items.map((item) => (
          <article key={item._id} className="facility-card">
            <div
              className="thumb"
              style={{
                backgroundImage: `url("${item.imageUrl}")`,
                cursor: "default",
                opacity: item.active === false ? 0.45 : 1,
              }}
            >
              <span className="thumb-label">
                {item.category}
                {item.active === false ? " · 숨김" : ""}
              </span>
            </div>
            <div className="body">
              <h3>{item.title}</h3>
              <p>{item.description}</p>
              <div className="inline-actions">
                <button
                  className="btn btn-ghost"
                  type="button"
                  onClick={() => openEdit(item)}
                >
                  수정
                </button>
                <button
                  className="btn btn-ghost"
                  type="button"
                  onClick={() => remove(item._id)}
                >
                  삭제
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {modal}
    </div>
  );
}
