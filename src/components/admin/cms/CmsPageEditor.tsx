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
  const [loading, setLoading] = useState(false);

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
    setMessage("");
    setActiveSlotId("title");
    load(pageKey);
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
    setMessage("");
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
    setLoading(false);
    setMessage(res.ok ? "저장되었습니다." : "저장 실패");
  }

  async function resetPage() {
    if (!confirm("이 페이지 내용을 기본값으로 초기화할까요?")) return;
    await fetch(`/api/pages?key=${pageKey}`, { method: "DELETE" });
    await load(pageKey);
    setMessage("기본값으로 초기화되었습니다.");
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
                    onSelect={setActiveSlotId}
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
                      <p className="rd-label">ABOUT</p>
                      <h2
                        className={slotClass("title", "rd-title")}
                        data-slot="title"
                        role="button"
                        tabIndex={0}
                        style={slotStyle("title")}
                        onClick={selectSlot("title")}
                        onKeyDown={slotKeyDown("title")}
                      >
                        {form.title || current.label}
                      </h2>
                      <p
                        className={slotClass(
                          "subtitle",
                          `rd-lead${form.subtitle ? "" : " cms-slot-placeholder"}`
                        )}
                        data-slot="subtitle"
                        role="button"
                        tabIndex={0}
                        style={slotStyle("subtitle")}
                        onClick={selectSlot("subtitle")}
                        onKeyDown={slotKeyDown("subtitle")}
                      >
                        {form.subtitle || "부제 — 클릭해 입력"}
                      </p>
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
                      <p className="rd-label">{current.label}</p>
                      <h2
                        className={slotClass("title", "rd-title")}
                        data-slot="title"
                        role="button"
                        tabIndex={0}
                        style={slotStyle("title")}
                        onClick={selectSlot("title")}
                        onKeyDown={slotKeyDown("title")}
                      >
                        {form.title || current.label}
                      </h2>
                      <p
                        className={slotClass(
                          "subtitle",
                          `rd-lead${form.subtitle ? "" : " cms-slot-placeholder"}`
                        )}
                        data-slot="subtitle"
                        role="button"
                        tabIndex={0}
                        style={slotStyle("subtitle")}
                        onClick={selectSlot("subtitle")}
                        onKeyDown={slotKeyDown("subtitle")}
                      >
                        {form.subtitle || "부제 — 클릭해 입력"}
                      </p>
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
                  {pageKey === "facilities" && (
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
        </div>
      }
      panel={
        <CmsSlotPanel
          pathLabel={slotPath(pageKey, activeSlotId)}
          slots={slots}
          activeSlotId={activeSlotId}
          onSelectSlot={setActiveSlotId}
          slotStyles={form.slotStyles}
          onSlotStylesChange={(slotStyles) =>
            setForm((f) => ({ ...f, slotStyles }))
          }
          textValue={fieldText(activeSlotId)}
          onTextChange={(v) => setFieldText(activeSlotId, v)}
          imageUrl={visual.imageUrl}
          onImageUrlChange={(url) => setVisual((v) => ({ ...v, imageUrl: url }))}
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
          extraActions={extra}
        />
      }
    />
  );
}