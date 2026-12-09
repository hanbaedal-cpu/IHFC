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

function todayKey() {
  const now = new Date();
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  return kst.toISOString().slice(0, 10);
}

function hideKey(id: string) {
  return `ihfc_popup_hide_${id}`;
}

function isHiddenToday(id: string) {
  try {
    return window.localStorage.getItem(hideKey(id)) === todayKey();
  } catch {
    return false;
  }
}

function safePopupHref(url?: string) {
  const v = (url || "").trim();
  if (!v) return "";
  if (v.startsWith("/") && !v.startsWith("//")) return v;
  if (/^https?:\/\//i.test(v)) return v;
  return "";
}

/**
 * 메인(/) 접속 시 모달로 표시.
 * 닫기는 현재 화면에서만 유지되며, 「오늘 하루 보지 않기」는 KST 자정까지 숨깁니다.
 */
export function SitePopup({
  labels = {
    detail: "자세히 보기",
    hideToday: "오늘 하루 보지 않기",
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
      .then((data) => {
        const list: PopupItem[] = data.items || [];
        setItems(list.filter((item) => !isHiddenToday(item._id)));
      })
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
  const safeHref = safePopupHref(current.linkUrl);
  const external = !!safeHref && !safeHref.startsWith("/");

  function close() {
    setClosed((c) => ({ ...c, [current._id]: true }));
  }

  function hideToday() {
    try {
      window.localStorage.setItem(hideKey(current._id), todayKey());
    } catch {
      /* localStorage 차단 환경 무시 */
    }
    close();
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
          {safeHref && (
            <a
              className="btn btn-primary"
              href={safeHref}
              {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
              onClick={close}
            >
              {current.linkLabel || labels.detail}
            </a>
          )}
          <button className="btn btn-ghost" type="button" onClick={hideToday}>
            {labels.hideToday || "오늘 하루 보지 않기"}
          </button>
          <button className="btn btn-ghost" type="button" onClick={close}>
            {labels.close}
          </button>
        </div>
      </div>
    </div>
  );
}
