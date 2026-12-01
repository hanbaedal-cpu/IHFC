"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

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
    fetch("/api/gallery")
      .then((r) => r.json())
      .then((data) => setItems(data.items || []))
      .finally(() => setLoading(false));
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="cms-gallery-modal-backdrop"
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
    </div>
  );
}