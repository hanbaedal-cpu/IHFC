"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

type GalleryItem = {
  _id: string;
  title: string;
  imageUrl: string;
  category?: string;
};

type Props = {
  open: boolean;
  onClose: () => void;
  onPick: (imageUrl: string) => void;
  currentUrl?: string;
};

export function GalleryPickerModal({
  open,
  onClose,
  onPick,
  currentUrl = "",
}: Props) {
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    fetch("/api/gallery", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => setItems(data.items || []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  // 패널(aside) 안에 두면 뒤에 가려져 선택할 수 없으므로 body 포털로 맨 앞에 띄웁니다.
  return createPortal(
    <div
      className="cms-gallery-modal-backdrop gallery-picker-backdrop"
      role="presentation"
      onClick={onClose}
    >
      <div
        className="cms-gallery-modal"
        role="dialog"
        aria-label="갤러리에서 이미지 선택"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="cms-gallery-modal-head">
          <div>
            <h3>갤러리에서 선택</h3>
            <p>
              업무관리 → 갤러리에서 업로드한 이미지를 CMS에 연결합니다.
            </p>
          </div>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            닫기
          </button>
        </header>
        {loading ? (
          <p className="cms-gallery-modal-empty">불러오는 중…</p>
        ) : items.length === 0 ? (
          <div className="cms-gallery-modal-empty">
            <p>등록된 이미지가 없습니다.</p>
            <Link className="btn btn-primary" href="/admin/gallery">
              갤러리에서 이미지 등록
            </Link>
          </div>
        ) : (
          <ul className="cms-gallery-modal-grid">
            {items.map((item) => {
              const selected = currentUrl === item.imageUrl;
              return (
                <li key={item._id}>
                  <button
                    type="button"
                    className={
                      selected
                        ? "cms-gallery-pick is-selected"
                        : "cms-gallery-pick"
                    }
                    onClick={() => {
                      onPick(item.imageUrl);
                      onClose();
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.imageUrl} alt={item.title} />
                    <span>{item.title}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <footer className="cms-gallery-modal-foot">
          <Link className="btn btn-ghost" href="/admin/gallery" target="_blank">
            갤러리 관리 열기
          </Link>
        </footer>
      </div>
    </div>,
    document.body
  );
}