"use client";

import { useEffect, useMemo, useState } from "react";
import { CmsEditorStage } from "@/components/admin/cms/CmsEditorStage";
import { CmsEditableSlot } from "@/components/admin/cms/CmsEditableSlot";
import { CmsSlotPanel } from "@/components/admin/cms/CmsSlotPanel";
import { pageCmsSlotsFor, slotPath } from "@/lib/cms-slots";
import {
  buildCmsSlotStyle,
  getSlotStyle,
  pickSlotStyles,
  type CmsSlotStyle,
} from "@/lib/cms-slot-style";
import { FACILITIES } from "@/lib/site-content";
import {
  CmsFacilityPanel,
  type FacilityCard,
} from "@/components/admin/cms/CmsFacilityPanel";
import { CmsGuidePanel, type GuideCard } from "@/components/admin/cms/CmsGuidePanel";
import { GUIDE_STEPS } from "@/lib/site-content";

const GUIDE_ICONS = ["☎", "🏥", "♥", "🚗", "⚱"];
import { t } from "@/lib/i18n/dictionaries";
import { getCmsMenuItem } from "@/lib/cms-slug";
import { getManagePreviewImage } from "@/lib/sitemap";
import type { SitePageKey } from "@/lib/site-menu";
import {
  buildVisualStyle,
  DEFAULT_VISUAL_STYLE,
  pickVisualStyle,
  type VisualStyle,
} from "@/lib/visual-style";

type PageItem = {
  key: string;
  title: string;
  subtitle?: string;
  body?: string;
  fontSizePercent?: number;
  slotStyles?: Record<string, CmsSlotStyle>;
};

type PageKey = Exclude<SitePageKey, "home">;

type FormState = {
  title: string;
  subtitle: string;
  body: string;
  fontSizePercent: number;
  slotStyles: Record<string, CmsSlotStyle>;
};

export function CmsPageEditor({ pageKey }: { pageKey: PageKey }) {
  const current = getCmsMenuItem(pageKey);
  const [form, setForm] = useState<FormState>({
    title: "",
    subtitle: "",
    body: "",
    fontSizePercent: 100,
    slotStyles: {},
  });
  const [visual, setVisual] = useState<VisualStyle>({ ...DEFAULT_VISUAL_STYLE });
  const [activeSlotId, setActiveSlotId] = useState("title");
  const [message, setMessage] = useState("");
  const [messageError, setMessageError] = useState(false);
  const [pendingSave, setPendingSave] = useState(false);
  const [loading, setLoading] = useState(false);

  function notify(text: string, isError = false) {
    setMessage(text);
    setMessageError(isError);
  }
  const [facilities, setFacilities] = useState<FacilityCard[]>([]);
  const [facIndex, setFacIndex] = useState(0);
  const facilityMode = pageKey === "facilities" && activeSlotId.startsWith("facility:");

  const [guideSteps, setGuideSteps] = useState<GuideCard[]>([]);
  const [guideIndex, setGuideIndex] = useState(0);
  const [sitePhone, setSitePhone] = useState("032-500-0444");
  const guideMode = pageKey === "guide" && activeSlotId.startsWith("guide:");

  async function loadGuideSteps() {
    const res = await fetch("/api/guide-steps");
    const data = await res.json();
    setGuideSteps(
      Array.isArray(data.items) && data.items.length
        ? data.items
        : (GUIDE_STEPS as unknown as GuideCard[]).map((s) => ({
            ...s,
            items: [...s.items],
          }))
    );
    fetch("/api/settings")
      .then((r) => r.json())
      .then((d) => d?.settings?.phone && setSitePhone(d.settings.phone))
      .catch(() => undefined);
  }

  function selectGuide(i: number) {
    setGuideIndex(i);
    setActiveSlotId(`guide:${i}`);
  }

  function patchGuide(i: number, patch: Partial<GuideCard>) {
    setGuideSteps((list) =>
      list.map((item, idx) => (idx === i ? { ...item, ...patch } : item))
    );
  }

  function addGuide() {
    setGuideSteps((list) => [
      ...list,
      { meta: `${String(list.length + 1).padStart(2, "0")} · 새 단계`, title: "새 단계", items: [] },
    ]);
    selectGuide(guideSteps.length);
  }

  function removeGuide(i: number) {
    setGuideSteps((list) => list.filter((_, idx) => idx !== i));
    selectGuide(Math.max(0, i - 1));
  }

  function moveGuide(i: number, delta: -1 | 1) {
    const j = i + delta;
    setGuideSteps((list) => {
      if (j < 0 || j >= list.length) return list;
      const next = [...list];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
    selectGuide(j);
  }

  async function loadFacilities() {
    const res = await fetch("/api/facilities");
    const data = await res.json();
    setFacilities(
      Array.isArray(data.items) && data.items.length
        ? data.items
        : (FACILITIES as unknown as FacilityCard[]).map((f) => ({ ...f }))
    );
  }

  function selectFacility(i: number) {
    setFacIndex(i);
    setActiveSlotId(`facility:${i}`);
  }

  function patchFacility(i: number, patch: Partial<FacilityCard>) {
    setFacilities((list) =>
      list.map((item, idx) => (idx === i ? { ...item, ...patch } : item))
    );
  }

  function addFacility() {
    setFacilities((list) => [
      ...list,
      { name: "새 시설", size: "", desc: "", image: "" },
    ]);
    selectFacility(facilities.length);
  }

  function removeFacility(i: number) {
    setFacilities((list) => list.filter((_, idx) => idx !== i));
    selectFacility(Math.max(0, i - 1));
  }

  function moveFacility(i: number, delta: -1 | 1) {
    const j = i + delta;
    setFacilities((list) => {
      if (j < 0 || j >= list.length) return list;
      const next = [...list];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
    selectFacility(j);
  }

  const slots = pageCmsSlotsFor(pageKey);
  const previewImage = visual.imageUrl || getManagePreviewImage(pageKey);

  const textBlockStyle = useMemo(() => {
    const base = buildVisualStyle(visual);
    if (form.fontSizePercent !== 100) {
      base.fontSize = `${form.fontSizePercent}%`;
    }
    if (visual.backgroundColor) {
      base.padding = "1rem 1.15rem";
      base.borderRadius = "0.65rem";
    }
    return base;
  }, [visual, form.fontSizePercent]);

  const blockStyle: CmsSlotStyle = useMemo(
    () => ({
      fontFamily: visual.fontFamily,
      fontSizePercent: form.fontSizePercent,
      textColor: visual.textColor,
      backgroundColor: visual.backgroundColor,
      emphasis: visual.emphasis,
    }),
    [visual, form.fontSizePercent]
  );

  const slotStyle = (id: string) =>
    buildCmsSlotStyle(getSlotStyle(form.slotStyles, id), { paddingBg: true });

  // 공개 페이지와 동일한 라벨 (딕셔너리 기준: ABOUT US / FACILITIES / GUIDE / LOCATION)
  const pageLabel = t("ko", `${pageKey}.label`);

  // 공개 빈소안내 페이지와 동일: 본문(lead)은 중앙 정렬 유지
  const leadStyle =
    pageKey === "facilities"
      ? ({ marginInline: "auto", maxWidth: "40rem", ...slotStyle("body") } as React.CSSProperties)
      : slotStyle("body");

  // 편집 영역(제목/부제/본문) 각각에 실선 선택 표시를 붙이기 위한 공통 props
  const slotClass = (id: string, base: string) =>
    `${base} cms-editable-slot${activeSlotId === id ? " is-selected" : ""}`;
  const selectSlot =
    (id: string) => (e: React.MouseEvent) => {
      e.stopPropagation();
      setActiveSlotId(id);
    };
  const slotKeyDown =
    (id: string) => (e: React.KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        e.stopPropagation();
        setActiveSlotId(id);
      }
    };

  async function load(key: string) {
    const res = await fetch(`/api/pages?key=${key}`);
    const data = await res.json();
    const item: PageItem = data.item;
    const raw = item as unknown as Record<string, unknown>;
    setForm({
      title: item?.title || "",
      subtitle: item?.subtitle || "",
      body: item?.body || "",
      fontSizePercent:
        typeof item?.fontSizePercent === "number" ? item.fontSizePercent : 100,
      slotStyles: pickSlotStyles(raw),
    });
    setVisual(pickVisualStyle(raw));
  }

  useEffect(() => {
    notify("");
    setPendingSave(false);
    setActiveSlotId(pageKey === "about" ? "pageImage" : "title");
    load(pageKey);
    if (pageKey === "facilities") loadFacilities();
    if (pageKey === "guide") loadGuideSteps();
  }, [pageKey]);

  function fieldText(slotId: string): string {
    const def = slots.find((s) => s.id === slotId);
    if (!def?.field) return "";
    return form[def.field as keyof FormState] as string;
  }

  function setFieldText(slotId: string, value: string) {
    const def = slots.find((s) => s.id === slotId);
    if (!def?.field) return;
    setForm((f) => ({ ...f, [def.field!]: value }));
  }

  async function save() {
    setLoading(true);
    notify("");
    try {
      const res = await fetch("/api/pages", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          key: pageKey,
          title: form.title,
          subtitle: form.subtitle,
          body: form.body,
          fontSizePercent: form.fontSizePercent,
          slotStyles: form.slotStyles,
          ...visual,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        notify(
          err?.error ||
            (res.status === 401
              ? "로그인이 만료되었습니다. 다시 로그인해 주세요."
              : "저장에 실패했습니다."),
          true
        );
        return;
      }
      if (pageKey === "facilities") {
        const facRes = await fetch("/api/facilities", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ items: facilities }),
        });
        if (!facRes.ok) {
          const err = await facRes.json().catch(() => null);
          notify(err?.error || "시설 카드 저장 실패 (이름은 필수입니다)", true);
          return;
        }
      }
      if (pageKey === "guide") {
        const guideRes = await fetch("/api/guide-steps", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ items: guideSteps }),
        });
        if (!guideRes.ok) {
          const err = await guideRes.json().catch(() => null);
          notify(
            err?.error || "이용안내 저장 실패 (단계 제목은 필수입니다)",
            true
          );
          return;
        }
      }
      setPendingSave(false);
      notify("저장되었습니다.");
    } catch {
      notify("저장 중 오류가 발생했습니다. 네트워크를 확인해 주세요.", true);
    } finally {
      setLoading(false);
    }
  }

  async function resetPage() {
    if (!confirm("이 페이지 내용을 기본값으로 초기화할까요?")) return;
    await fetch(`/api/pages?key=${pageKey}`, { method: "DELETE" });
    if (pageKey === "facilities") {
      await fetch("/api/facilities", { method: "DELETE" });
      await loadFacilities();
      setActiveSlotId("title");
    }
    if (pageKey === "guide") {
      await fetch("/api/guide-steps", { method: "DELETE" });
      await loadGuideSteps();
      setActiveSlotId("title");
    }
    await load(pageKey);
    setPendingSave(false);
    notify("기본값으로 초기화되었습니다.");
  }

  function selectSlotAndScroll(id: string) {
    setActiveSlotId(id);
    if (typeof window !== "undefined" && window.matchMedia("(max-width: 1100px)").matches) {
      window.requestAnimationFrame(() => {
        document
          .getElementById("cms-slot-panel")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  }

  const extra = (
    <div className="cms-slot-extra">
      <button type="button" className="btn btn-ghost" onClick={resetPage}>
        기본값 복구
      </button>
    </div>
  );

  return (
    <CmsEditorStage
      preview={
        <div className="cms-preview-surface">
          <section className="rd-section admin-visual-section">
            <div
              className={
                pageKey === "about"
                  ? "rd-wrap rd-about-grid"
                  : "rd-wrap admin-visual-section-inner"
              }
            >
              {pageKey === "about" ? (
                <>
                  <CmsEditableSlot
                    slotId="pageImage"
                    selected={activeSlotId === "pageImage"}
                    onSelect={selectSlotAndScroll}
                    className="rd-about-photo"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={previewImage} alt={current.label} />
                  </CmsEditableSlot>
                  <CmsEditableSlot
                    slotId="textBlock"
                    selected={activeSlotId === "textBlock"}
                    onSelect={setActiveSlotId}
                    as="div"
                  >
                    <div style={textBlockStyle}>
                      <p className="rd-label">{pageLabel}</p>
                      <h1
                        className={slotClass("title", "rd-title")}
                        data-slot="title"
                        role="button"
                        tabIndex={0}
                        style={slotStyle("title")}
                        onClick={selectSlot("title")}
                        onKeyDown={slotKeyDown("title")}
                      >
                        {form.title || current.label}
                      </h1>
                      <p
                        className={slotClass("body", "rd-lead")}
                        data-slot="body"
                        role="button"
                        tabIndex={0}
                        style={slotStyle("body")}
                        onClick={selectSlot("body")}
                        onKeyDown={slotKeyDown("body")}
                      >
                        {form.body}
                      </p>
                    </div>
                  </CmsEditableSlot>
                </>
              ) : (
                <>
                  <CmsEditableSlot
                    slotId="textBlock"
                    selected={activeSlotId === "textBlock"}
                    onSelect={setActiveSlotId}
                    as="div"
                  >
                    <div style={textBlockStyle}>
                      <p className="rd-label">{pageLabel}</p>
                      <h1
                        className={slotClass("title", "rd-title")}
                        data-slot="title"
                        role="button"
                        tabIndex={0}
                        style={slotStyle("title")}
                        onClick={selectSlot("title")}
                        onKeyDown={slotKeyDown("title")}
                      >
                        {form.title || current.label}
                      </h1>
                      <p
                        className={slotClass("body", "rd-lead")}
                        data-slot="body"
                        role="button"
                        tabIndex={0}
                        style={leadStyle}
                        onClick={selectSlot("body")}
                        onKeyDown={slotKeyDown("body")}
                      >
                        {form.body}
                      </p>
                    </div>
                  </CmsEditableSlot>
                  {pageKey === "guide" && (
                    <>
                      <div className="rd-guide-steps">
                        {guideSteps.map((step, i) => (
                          <article
                            key={i}
                            className={`rd-guide-step cms-editable-slot${
                              guideMode && guideIndex === i ? " is-selected" : ""
                            }`}
                            data-slot={`guide:${i}`}
                            role="button"
                            tabIndex={0}
                            onClick={() => selectGuide(i)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                selectGuide(i);
                              }
                            }}
                          >
                            <div className="rd-guide-head">
                              <div className="rd-guide-icon" aria-hidden>
                                {GUIDE_ICONS[i] || "·"}
                              </div>
                              <div>
                                <p className="rd-guide-meta">{step.meta}</p>
                                <h2 style={{ margin: "0.25rem 0 0", fontSize: "1.05rem" }}>
                                  {step.title}
                                </h2>
                              </div>
                            </div>
                            <ul>
                              {step.items
                                .filter((line) => line.trim())
                                .map((line, k) => (
                                <li key={k}>
                                  <span className="dot" />
                                  <span>{line}</span>
                                </li>
                              ))}
                            </ul>
                          </article>
                        ))}
                      </div>
                      <div className="rd-guide-cta">
                        <div>
                          <p>{t("ko", "guide.help")}</p>
                          <strong>{t("ko", "guide.help2")}</strong>
                        </div>
                        <a href={`tel:${sitePhone.replace(/\D/g, "")}`} onClick={(e) => e.preventDefault()}>
                          ☎ {sitePhone}
                        </a>
                      </div>
                    </>
                  )}
                  {pageKey === "facilities" && (
                    <>
                      <p className="cms-fac-preview-hint">
                        카드를 클릭해 내용을 편집하고, ▲▼으로{" "}
                        <strong>공개 페이지 표시 순서</strong>를 바꾼 뒤 저장하세요.
                      </p>
                      <div className="rd-fac-grid">
                        {facilities.map((item, i) => (
                          <article
                            key={i}
                            className={`rd-fac-card cms-editable-slot${
                              facilityMode && facIndex === i ? " is-selected" : ""
                            }`}
                            data-slot={`facility:${i}`}
                            role="button"
                            tabIndex={0}
                            onClick={() => selectFacility(i)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                selectFacility(i);
                              }
                            }}
                          >
                            <span className="cms-fac-order-badge" aria-hidden>
                              {i + 1}
                            </span>
                            <div
                              className="cms-fac-card-reorder"
                              role="group"
                              aria-label={`${item.name || "카드"} 순서`}
                              onClick={(e) => e.stopPropagation()}
                              onKeyDown={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                disabled={i === 0}
                                aria-label="앞으로"
                                onClick={() => moveFacility(i, -1)}
                              >
                                ▲
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                disabled={i === facilities.length - 1}
                                aria-label="뒤로"
                                onClick={() => moveFacility(i, 1)}
                              >
                                ▼
                              </button>
                            </div>
                            <div className="rd-fac-media">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              {item.image ? (
                                <img src={item.image} alt={item.name} />
                              ) : (
                                <span className="cms-slot-placeholder">이미지를 선택하세요</span>
                              )}
                            </div>
                            <div className="rd-fac-body">
                              <p className="size">{item.size}</p>
                              <h3>{item.name}</h3>
                              <p>{item.desc}</p>
                            </div>
                          </article>
                        ))}
                      </div>
                    </>
                  )}
                </>
              )}
            </div>
          </section>
        </div>
      }
      panel={
        guideMode ? (
          <CmsGuidePanel
            steps={guideSteps}
            index={Math.min(guideIndex, Math.max(0, guideSteps.length - 1))}
            onSelect={selectGuide}
            onChange={patchGuide}
            onAdd={addGuide}
            onRemove={removeGuide}
            onMove={moveGuide}
            onBack={() => setActiveSlotId("title")}
            onSave={save}
            saving={loading}
            message={message}
            extraActions={extra}
          />
        ) : facilityMode ? (
          <CmsFacilityPanel
            items={facilities}
            index={Math.min(facIndex, Math.max(0, facilities.length - 1))}
            onSelect={selectFacility}
            onChange={patchFacility}
            onAdd={addFacility}
            onRemove={removeFacility}
            onMove={moveFacility}
            onBack={() => setActiveSlotId("title")}
            onSave={save}
            saving={loading}
            message={message}
            extraActions={extra}
          />
        ) : (
        <CmsSlotPanel
          pathLabel={slotPath(pageKey, activeSlotId)}
          slots={slots}
          activeSlotId={activeSlotId}
          onSelectSlot={selectSlotAndScroll}
          slotStyles={form.slotStyles}
          onSlotStylesChange={(slotStyles) =>
            setForm((f) => ({ ...f, slotStyles }))
          }
          textValue={fieldText(activeSlotId)}
          onTextChange={(v) => setFieldText(activeSlotId, v)}
          imageUrl={visual.imageUrl}
          onImageUrlChange={(url) => {
            setVisual((v) => ({ ...v, imageUrl: url }));
            setPendingSave(true);
            notify(
              "이미지가 선택되었습니다. 아래 「저장」을 눌러야 반영됩니다."
            );
          }}
          blockStyle={blockStyle}
          onBlockStyleChange={(next) => {
            setVisual((v) => ({
              ...v,
              fontFamily: next.fontFamily ?? v.fontFamily,
              textColor: next.textColor ?? v.textColor,
              backgroundColor: next.backgroundColor ?? v.backgroundColor,
              emphasis: next.emphasis ?? v.emphasis,
            }));
            setForm((f) => ({
              ...f,
              fontSizePercent: next.fontSizePercent ?? f.fontSizePercent,
            }));
          }}
          onSave={save}
          saving={loading}
          message={message}
          messageError={messageError}
          pendingSave={pendingSave}
          extraActions={extra}
        />
        )
      }
    />
  );
}