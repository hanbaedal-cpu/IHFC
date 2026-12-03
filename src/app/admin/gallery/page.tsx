"use client";

import { useEffect, useState } from "react";
import { GalleryImageUpload } from "@/components/admin/GalleryImageUpload";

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
  category: "시설",
  active: true,
  sortOrder: 0,
};

export default function AdminGalleryPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [form, setForm] = useState<Form>(empty);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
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

  function reset() {
    setForm(empty);
    setEditingId(null);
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
      notify(editingId ? "수정되었습니다." : "갤러리에 등록되었습니다.");
      reset();
      await load();
    } catch {
      notify("저장 중 오류가 발생했습니다. 네트워크 상태를 확인해 주세요.", true);
    } finally {
      setSaving(false);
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
      if (editingId === id) reset();
      notify("삭제되었습니다.");
      await load();
    } catch {
      notify("삭제 중 오류가 발생했습니다.", true);
    }
  }

  return (
    <div>
      <h1>갤러리</h1>
      <p className="admin-gallery-lead">
        업로드한 이미지는 MongoDB에 저장됩니다. 파일을 업로드한 뒤{" "}
        <strong>「{editingId ? "수정" : "등록"}」</strong> 버튼을 눌러야 갤러리 목록에
        추가되며, 등록 후 홈페이지관리(CMS)·팝업에서 갤러리 사진으로 선택할 수
        있습니다. 외부 CDN URL은 아래란에 직접 입력할 수도 있습니다.
      </p>
      <form className="panel" onSubmit={save}>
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
            onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))}
            placeholder="/api/gallery/media/…"
            required
          />
        </div>
        <div className="field">
          <label>설명</label>
          <textarea
            rows={3}
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
          />
        </div>
        <div className="field">
          <label>분류</label>
          <input
            value={form.category}
            onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
          />
        </div>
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
        <label className="admin-popup-check">
          <input
            type="checkbox"
            checked={form.active}
            onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))}
          />
          사용함 (끄면 공개 갤러리에서 숨김)
        </label>
        <div className="inline-actions">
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
                  onClick={() => {
                    setEditingId(item._id);
                    setForm({
                      title: item.title,
                      imageUrl: item.imageUrl,
                      description: item.description || "",
                      category: item.category || "시설",
                      active: item.active ?? true,
                      sortOrder: item.sortOrder ?? 0,
                    });
                    notify("");
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                >
                  수정
                </button>
                <button className="btn btn-ghost" type="button" onClick={() => remove(item._id)}>
                  삭제
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
