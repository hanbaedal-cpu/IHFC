"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

type PopupItem = {
  _id: string;
  title: string;
  body?: string;
  imageUrl?: string;
  linkUrl?: string;
  linkLabel?: string;
};

type PopupLabels = {
  detail: string;
  hideToday?: string;
  close: string;
};

/**
 * 메인(/) 접속 시 모달로 표시.
 * 닫기는 현재 화면에서만 유지되며, 다른 메뉴로 이동했다가 메인에 다시 들어오면 다시 표시됩니다.
 */
export function SitePopup({
  labels = {
    detail: "자세히 보기",
    close: "닫기",
  },
}: {
  labels?: PopupLabels;
}) {
  const pathname = usePathname();
  const isMain = pathname === "/";
  const [items, setItems] = useState<PopupItem[]>([]);
  const [closed, setClosed] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!isMain) return;
    setClosed({});
    fetch("/api/popups?active=1", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => setItems(data.items || []))
      .catch(() => undefined);
  }, [isMain]);

  useEffect(() => {
    if (!isMain || !items.length) return;
    function onKey(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      setClosed((c) => {
        const first = items.find((item) => !c[item._id]);
        return first ? { ...c, [first._id]: true } : c;
      });
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isMain, items]);

  if (!isMain) return null;
  const visible = items.filter((item) => !closed[item._id]);
  if (!visible.length) return null;
  const current = visible[0];
  const external = !!current.linkUrl && !current.linkUrl.startsWith("/");

  function close() {
    setClosed((c) => ({ ...c, [current._id]: true }));
  }

  return (
    <div
      className="popup-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={current.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="popup-card">
        <h3>{current.title}</h3>
        {current.imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={current.imageUrl} alt={current.title} />
        )}
        {current.body && <p style={{ whiteSpace: "pre-wrap" }}>{current.body}</p>}
        <div className="inline-actions">
          {current.linkUrl && (
            <a
              className="btn btn-primary"
              href={current.linkUrl}
              {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
              onClick={close}
            >
              {current.linkLabel || labels.detail}
            </a>
          )}
          <button className="btn btn-ghost" type="button" onClick={close}>
            {labels.close}
          </button>
        </div>
      </div>
    </div>
  );
}
