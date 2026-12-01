"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { FACILITIES, NAV_ITEMS } from "@/lib/site-content";
import { getManagePreviewImage } from "@/lib/sitemap";

type PageItem = {
  key: string;
  title: string;
  subtitle?: string;
  body?: string;
};

const PAGE_KEYS = NAV_ITEMS.map((item) => item.key);
type PageKey = (typeof PAGE_KEYS)[number];

function AdminPagesEditor() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const keyParam = searchParams.get("key") || "about";
  const selected = (PAGE_KEYS.includes(keyParam as PageKey)
    ? keyParam
    : "about") as PageKey;

  const current = useMemo(
    () => NAV_ITEMS.find((item) => item.key === selected) || NAV_ITEMS[0],
    [selected]
  );

  const [form, setForm] = useState({ title: "", subtitle: "", body: "" });
  const [message, setMessage] = useState("");
  const previewImage = getManagePreviewImage(selected);

  async function load(key: string) {
    const res = await fetch(`/api/pages?key=${key}`);
    const data = await res.json();
    const item: PageItem = data.item;
    setForm({
      title: item?.title || "",
      subtitle: item?.subtitle || "",
      body: item?.body || "",
    });
  }

  useEffect(() => {
    setMessage("");
    load(selected);
  }, [selected]);

  function selectKey(key: string) {
    router.replace(`/admin/pages?key=${key}`);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/pages", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: selected, ...form }),
    });
    setMessage(res.ok ? "저장되었습니다." : "저장 실패");
  }

  async function resetPage() {
    if (!confirm("이 페이지 내용을 기본값으로 초기화할까요?")) return;
    await fetch(`/api/pages?key=${selected}`, { method: "DELETE" });
    await load(selected);
    setMessage("기본값으로 초기화되었습니다.");
  }

  return (
    <div className="admin-visual-page">
      <div className="admin-visual-head">
        <div>
          <h1>{current.label}</h1>
          <p>홈페이지 서브메뉴와 동일한 이미지·화면으로 미리보며 수정합니다.</p>
        </div>
        <Link className="btn btn-ghost" href={current.href} target="_blank">
          실제 페이지
        </Link>
      </div>

      <div className="inline-actions" style={{ marginBottom: "1rem" }}>
        {NAV_ITEMS.map((item) => (
          <button
            key={item.key}
            type="button"
            className={`btn ${selected === item.key ? "btn-primary" : "btn-ghost"}`}
            onClick={() => selectKey(item.key)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <section className="rd-section admin-visual-section">
        <div
          className={
            selected === "about"
              ? "rd-wrap rd-about-grid"
              : "rd-wrap admin-visual-section-inner"
          }
        >
          {selected === "about" ? (
            <>
              <div className="rd-about-photo">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={previewImage} alt={current.label} />
              </div>
              <div>
                <p className="rd-label">ABOUT</p>
                <h2 className="rd-title">{form.title || current.label}</h2>
                {form.subtitle && <p className="rd-lead">{form.subtitle}</p>}
                <p className="rd-lead">{form.body}</p>
              </div>
            </>
          ) : (
            <>
              <div className="admin-visual-banner">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={previewImage} alt={current.label} />
              </div>
              <p className="rd-label">{current.label}</p>
              <h2 className="rd-title">{form.title || current.label}</h2>
              {form.subtitle && <p className="rd-lead">{form.subtitle}</p>}
              <p className="rd-lead">{form.body}</p>
              {selected === "facilities" && (
                <div className="admin-visual-facility-row">
                  {FACILITIES.slice(0, 3).map((item) => (
                    <figure key={item.name}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={item.image} alt={item.name} />
                      <figcaption>{item.name}</figcaption>
                    </figure>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </section>

      <form className="panel" onSubmit={save}>
        {message && <div className="msg ok">{message}</div>}
        <div className="field">
          <label>제목</label>
          <input
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            required
          />
        </div>
        <div className="field">
          <label>부제</label>
          <input
            value={form.subtitle}
            onChange={(e) => setForm((f) => ({ ...f, subtitle: e.target.value }))}
          />
        </div>
        <div className="field">
          <label>본문</label>
          <textarea
            rows={8}
            value={form.body}
            onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
          />
        </div>
        <div className="inline-actions">
          <button className="btn btn-primary" type="submit">
            저장
          </button>
          <button className="btn btn-ghost" type="button" onClick={resetPage}>
            기본값 복구
          </button>
          {selected === "facilities" && (
            <Link className="btn btn-ghost" href="/admin/gallery">
              시설 갤러리
            </Link>
          )}
        </div>
      </form>
    </div>
  );
}

export default function AdminPagesPage() {
  return (
    <Suspense fallback={<div>불러오는 중...</div>}>
      <AdminPagesEditor />
    </Suspense>
  );
}
