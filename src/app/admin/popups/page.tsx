"use client";

import { useEffect, useRef, useState } from "react";
import { GalleryPickerModal } from "@/components/admin/cms/GalleryPickerModal";
import { toKstDatetimeLocal } from "@/lib/time";

type Item = {
  _id: string;
  title: string;
  body?: string;
  imageUrl?: string;
  linkUrl?: string;
  linkLabel?: string;
  active?: boolean;
  startAt?: string | null;
  endAt?: string | null;
  sortOrder?: number;
};

type Form = {
  title: string;
  body: string;
  imageUrl: string;
  linkUrl: string;
  linkLabel: string;
  startAt: string;
  endAt: string;
  active: boolean;
  sortOrder: number;
};

const DEFAULT_LINK_LABEL = "자세히 보기";

const empty: Form = {
  title: "",
  body: "",
  imageUrl: "",
  linkUrl: "",
  linkLabel: DEFAULT_LINK_LABEL,
  startAt: "",
  endAt: "",
  active: true,
  sortOrder: 0,
};

/** 2026-10-13T15:45 → "10. 13. 15:45" */
function shortKst(value?: string | null) {
  const local = toKstDatetimeLocal(value);
  if (!local) return "";
  const [date, time] = local.split("T");
  const [, m, d] = date.split("-");
  return `${Number(m)}. ${Number(d)}. ${time}`;
}

function statusOf(item: Item) {
  if (item.active === false) return "사용 안 함";
  const now = Date.now();
  const start = item.startAt ? new Date(item.startAt).getTime() : null;
  const end = item.endAt ? new Date(item.endAt).getTime() : null;
  if (start !== null && now < start) return "예정";
  if (end !== null && now > end) return "종료됨";
  return "노출 중";
}

function periodOf(item: Item) {
  if (!item.startAt && !item.endAt) return "기간 제한 없음";
  return `${item.startAt ? shortKst(item.startAt) : ""}~${item.endAt ? shortKst(item.endAt) : ""}`;
}

export default function AdminPopupsPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [form, setForm] = useState<Form>(empty);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [imgError, setImgError] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  async function load() {
    const res = await fetch("/api/popups", { cache: "no-store" });
    const data = await res.json();
    setItems(data.items || []);
  }

  useEffect(() => {
    load();
  }, []);

  function notify(text: string, isError = false) {
    setMessage(text);
    setError(isError);
  }

  function reset() {
    setForm(empty);
    setEditingId(null);
  }

  async function uploadPoster(file: File) {
    setUploading(true);
    notify("");
    try {
      if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
        notify("JPEG · PNG · WebP · GIF 파일만 업로드할 수 있습니다.", true);
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        notify("파일 크기는 5MB 이하여야 합니다.", true);
        return;
      }
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/gallery/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        notify(data?.error || "업로드에 실패했습니다.", true);
        return;
      }
      if (!data?.url) {
        notify("서버가 이미지 주소를 반환하지 않았습니다.", true);
        return;
      }
      setForm((f) => ({ ...f, imageUrl: data.url }));
    } catch {
      notify("업로드 중 오류가 발생했습니다. 네트워크 상태를 확인해 주세요.", true);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (form.startAt && form.endAt && form.endAt < form.startAt) {
      notify("노출 종료 일시가 시작 일시보다 빠릅니다.", true);
      return;
    }
    setSaving(true);
    const payload = {
      ...form,
      linkLabel: form.linkLabel.trim() || DEFAULT_LINK_LABEL,
      startAt: form.startAt || null,
      endAt: form.endAt || null,
    };
    const res = await fetch("/api/popups", {
      method: editingId ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editingId ? { id: editingId, ...payload } : payload),
    });
    setSaving(false);
    if (!res.ok) {
      notify("저장에 실패했습니다.", true);
      return;
    }
    notify(editingId ? "수정되었습니다." : "등록되었습니다.");
    reset();
    load();
  }

  async function remove(item: Item) {
    if (!confirm(`'${item.title}' 팝업을 삭제할까요?`)) return;
    await fetch(`/api/popups?id=${item._id}`, { method: "DELETE" });
    if (editingId === item._id) reset();
    load();
  }

  function edit(item: Item) {
    setEditingId(item._id);
    setForm({
      title: item.title,
      body: item.body || "",
      imageUrl: item.imageUrl || "",
      linkUrl: item.linkUrl || "",
      linkLabel: item.linkLabel || DEFAULT_LINK_LABEL,
      startAt: toKstDatetimeLocal(item.startAt),
      endAt: toKstDatetimeLocal(item.endAt),
      active: item.active ?? true,
      sortOrder: item.sortOrder ?? 0,
    });
    notify("");
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div className="admin-popup-page">
      <h1>팝업 관리</h1>
      <p className="admin-popup-note">
        메인(/) 접속 시 모달 · 노출 시작/종료 · 「사용 안 함」OFF · 다른 메뉴 후 메인
        재진입 시 다시 표시
      </p>

      <form ref={formRef} className="admin-popup-card" onSubmit={save}>
        <h2>{editingId ? "팝업 수정" : "새 팝업"}</h2>
        {message && (
          <div className={`msg ${error ? "err" : "ok"}`}>{message}</div>
        )}

        <div className="field">
          <label>제목</label>
          <input
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            required
          />
        </div>

        <div className="field">
          <label>본문</label>
          <textarea
            rows={4}
            value={form.body}
            onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
          />
        </div>

        <div className="field">
          <label>포스터 (파일 업로드 또는 갤러리 사진)</label>
          <div className="admin-popup-poster">
            <div className="admin-popup-preview">
              {form.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={form.imageUrl}
                  src={form.imageUrl}
                  alt="포스터 미리보기"
                  onLoad={() => setImgError(false)}
                  onError={() => setImgError(true)}
                />
              ) : (
                <span>
                  선택한 이미지
                  <br />
                  미리보기
                </span>
              )}
            </div>
            <div className="admin-popup-poster-actions">
              <div className="inline-actions">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  hidden
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) uploadPoster(file);
                  }}
                />
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={uploading}
                  onClick={() => fileRef.current?.click()}
                >
                  {uploading ? "업로드 중…" : "이미지 선택"}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setGalleryOpen(true)}
                >
                  갤러리에서 고르기
                </button>
                {form.imageUrl && (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => setForm((f) => ({ ...f, imageUrl: "" }))}
                  >
                    이미지 제거
                  </button>
                )}
              </div>
              <p className="admin-popup-hint">
                갤러리에 올린 사진을 그대로 쓸 수 있습니다. JPEG · PNG · WebP · GIF,
                최대 5MB.
              </p>
              {form.imageUrl && (
                <code className="admin-popup-url">{form.imageUrl}</code>
              )}
              {form.imageUrl && imgError && (
                <p className="msg err admin-popup-img-error">
                  이미지를 불러오지 못했습니다. 저장된 이미지 주소가 깨졌거나
                  삭제되었을 수 있으니 다시 업로드해 주세요.
                </p>
              )}
            </div>
          </div>
          <GalleryPickerModal
            open={galleryOpen}
            onClose={() => setGalleryOpen(false)}
            currentUrl={form.imageUrl}
            onPick={(url) => setForm((f) => ({ ...f, imageUrl: url }))}
          />
        </div>

        <div className="admin-popup-grid">
          <div className="field">
            <label>링크 URL</label>
            <input
              value={form.linkUrl}
              placeholder="/support/notices/…"
              onChange={(e) => setForm((f) => ({ ...f, linkUrl: e.target.value }))}
            />
          </div>
          <div className="field">
            <label>링크 버튼</label>
            <input
              value={form.linkLabel}
              placeholder={DEFAULT_LINK_LABEL}
              onChange={(e) =>
                setForm((f) => ({ ...f, linkLabel: e.target.value }))
              }
            />
          </div>
          <div className="field">
            <label>노출 시작</label>
            <input
              type="datetime-local"
              value={form.startAt}
              onChange={(e) => setForm((f) => ({ ...f, startAt: e.target.value }))}
            />
          </div>
          <div className="field">
            <label>노출 종료</label>
            <input
              type="datetime-local"
              value={form.endAt}
              onChange={(e) => setForm((f) => ({ ...f, endAt: e.target.value }))}
            />
          </div>
          <label className="admin-popup-check">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))}
            />
            사용함
          </label>
          <div className="field">
            <label>순서 (작을수록 먼저)</label>
            <input
              type="number"
              value={form.sortOrder}
              onChange={(e) =>
                setForm((f) => ({ ...f, sortOrder: Number(e.target.value) || 0 }))
              }
            />
          </div>
        </div>

        <div className="inline-actions" style={{ marginTop: "1rem" }}>
          <button className="btn btn-primary" type="submit" disabled={saving}>
            {saving ? "저장 중…" : editingId ? "수정" : "등록"}
          </button>
          {editingId && (
            <button className="btn btn-ghost" type="button" onClick={reset}>
              취소
            </button>
          )}
        </div>
      </form>

      <section className="admin-popup-card">
        <h2>목록 ({items.length})</h2>
        {items.length === 0 ? (
          <p className="admin-popup-hint">등록된 팝업이 없습니다.</p>
        ) : (
          <ul className="admin-popup-list">
            {items.map((item) => (
              <li key={item._id}>
                <div className="admin-popup-thumb">
                  {item.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.imageUrl} alt={item.title} />
                  ) : (
                    <span>이미지 없음</span>
                  )}
                </div>
                <div className="admin-popup-info">
                  <strong>{item.title}</strong>
                  <small>
                    {statusOf(item)} · {periodOf(item)}
                  </small>
                </div>
                <div className="inline-actions">
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => edit(item)}
                  >
                    수정
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => remove(item)}
                  >
                    삭제
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
