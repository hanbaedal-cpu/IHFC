"use client";

import { useEffect, useMemo, useState } from "react";
import { CmsEditorStage } from "@/components/admin/cms/CmsEditorStage";
import { CmsEditableSlot } from "@/components/admin/cms/CmsEditableSlot";
import { CmsSlotPanel } from "@/components/admin/cms/CmsSlotPanel";
import { HOME_CMS_SLOTS, slotPath } from "@/lib/cms-slots";
import {
  buildCmsSlotStyle,
  getSlotStyle,
  pickSlotStyles,
  type CmsSlotStyle,
} from "@/lib/cms-slot-style";
import { HERO_IMAGE } from "@/lib/site-content";
import {
  buildHeroMaskStyle,
  buildVisualStyle,
  pickVisualStyle,
  type FontFamily,
} from "@/lib/visual-style";

type Settings = {
  phone: string;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  consultLabel: string;
  consultTitle: string;
  consultLead: string;
  consultName: string;
  consultPhone: string;
  consultSubmit: string;
  heroImageUrl: string;
  fontFamily: FontFamily;
  fontSize: string;
  textColor: string;
  backgroundColor: string;
  emphasis: boolean;
  heroMaskColor: string;
  heroMaskOpacity: number;
  heroMaskEnd: number;
  fontSizePercent: number;
  slotStyles: Record<string, CmsSlotStyle>;
};

const empty: Settings = {
  phone: "",
  heroEyebrow: "",
  heroTitle: "",
  heroSubtitle: "",
  consultLabel: "24H CONSULTATION",
  consultTitle: "빠른 상담 신청",
  consultLead: "남겨주신 연락처로 전문 장례지도사가 안내해 드립니다.",
  consultName: "이름",
  consultPhone: "연락처 010-0000-0000",
  consultSubmit: "상담 신청하기",
  heroImageUrl: "",
  fontFamily: "noto-sans",
  fontSize: "md",
  textColor: "",
  backgroundColor: "",
  emphasis: false,
  heroMaskColor: "#f3f5f3",
  heroMaskOpacity: 95,
  heroMaskEnd: 78,
  fontSizePercent: 100,
  slotStyles: {},
};

export function CmsHomeEditor() {
  const [settings, setSettings] = useState<Settings>(empty);
  const [activeSlotId, setActiveSlotId] = useState("heroTitle");
  const [message, setMessage] = useState("");
  const [messageError, setMessageError] = useState(false);
  const [pendingSave, setPendingSave] = useState(false);
  const [loading, setLoading] = useState(false);

  function notify(text: string, isError = false) {
    setMessage(text);
    setMessageError(isError);
  }

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((data) => {
        const raw = data.settings || {};
        setSettings({
          ...empty,
          phone: raw.phone || "",
          heroEyebrow: raw.heroEyebrow || "",
          heroTitle: raw.heroTitle || "",
          heroSubtitle: raw.heroSubtitle || "",
          consultLabel: raw.consultLabel || empty.consultLabel,
          consultTitle: raw.consultTitle || empty.consultTitle,
          consultLead: raw.consultLead || empty.consultLead,
          consultName: raw.consultName || empty.consultName,
          consultPhone: raw.consultPhone || empty.consultPhone,
          consultSubmit: raw.consultSubmit || empty.consultSubmit,
          heroImageUrl: raw.heroImageUrl || "",
          fontFamily: raw.fontFamily || "noto-sans",
          fontSize: raw.fontSize || "md",
          textColor: raw.textColor || "",
          backgroundColor: raw.backgroundColor || "",
          emphasis: raw.emphasis === true,
          heroMaskColor: raw.heroMaskColor || "#f3f5f3",
          heroMaskOpacity:
            typeof raw.heroMaskOpacity === "number" ? raw.heroMaskOpacity : 95,
          heroMaskEnd:
            typeof raw.heroMaskEnd === "number" ? raw.heroMaskEnd : 78,
          fontSizePercent:
            typeof raw.fontSizePercent === "number" ? raw.fontSizePercent : 100,
          slotStyles: pickSlotStyles(raw as Record<string, unknown>),
        });
      });
  }, []);

  const copyStyle = useMemo(() => {
    const visual = pickVisualStyle(settings as unknown as Record<string, unknown>);
    const base = buildVisualStyle(visual);
    if (settings.fontSizePercent !== 100) {
      base.fontSize = `${settings.fontSizePercent}%`;
    }
    if (visual.backgroundColor) {
      base.padding = "1rem 1.15rem";
      base.borderRadius = "0.65rem";
    }
    return base;
  }, [settings]);

  const blockStyle: CmsSlotStyle = useMemo(
    () => ({
      fontFamily: settings.fontFamily,
      fontSizePercent: settings.fontSizePercent,
      textColor: settings.textColor,
      backgroundColor: settings.backgroundColor,
      emphasis: settings.emphasis,
      heroMaskColor: settings.heroMaskColor,
      heroMaskOpacity: settings.heroMaskOpacity,
      heroMaskEnd: settings.heroMaskEnd,
    }),
    [settings]
  );

  function fieldText(slotId: string): string {
    const def = HOME_CMS_SLOTS.find((s) => s.id === slotId);
    if (!def?.field) return "";
    return settings[def.field as keyof Settings] as string;
  }

  function setFieldText(slotId: string, value: string) {
    const def = HOME_CMS_SLOTS.find((s) => s.id === slotId);
    if (!def?.field) return;
    setSettings((s) => ({ ...s, [def.field!]: value }));
  }

  async function save() {
    setLoading(true);
    notify("");
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: settings.phone,
          heroEyebrow: settings.heroEyebrow,
          heroTitle: settings.heroTitle,
          heroSubtitle: settings.heroSubtitle,
          consultLabel: settings.consultLabel,
          consultTitle: settings.consultTitle,
          consultLead: settings.consultLead,
          consultName: settings.consultName,
          consultPhone: settings.consultPhone,
          consultSubmit: settings.consultSubmit,
          heroImageUrl: settings.heroImageUrl,
          fontFamily: settings.fontFamily,
          fontSize: settings.fontSize,
          textColor: settings.textColor,
          backgroundColor: settings.backgroundColor,
          emphasis: settings.emphasis,
          heroMaskColor: settings.heroMaskColor,
          heroMaskOpacity: settings.heroMaskOpacity,
          heroMaskEnd: settings.heroMaskEnd,
          fontSizePercent: settings.fontSizePercent,
          slotStyles: settings.slotStyles,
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
      setPendingSave(false);
      notify("저장되었습니다.");
    } catch {
      notify("저장 중 오류가 발생했습니다. 네트워크를 확인해 주세요.", true);
    } finally {
      setLoading(false);
    }
  }

  const phone = settings.phone || "032-500-0444";
  const eyebrow = settings.heroEyebrow || "마지막 순간까지 정성을 다합니다";
  const heroTitle =
    settings.heroTitle || "깊은 슬픔 곁에\n따뜻한 위로가 되겠습니다";
  const heroTitleNormalized = heroTitle.replace(/\s+/g, " ").trim();
  const heroTitleIsDefault =
    heroTitleNormalized === "깊은 슬픔 곁에 따뜻한 위로가 되겠습니다" ||
    heroTitle.replace(/\r/g, "") === "깊은 슬픔 곁에\n따뜻한 위로가 되겠습니다";
  const subtitle =
    settings.heroSubtitle ||
    "유가족의 마음을 먼저 헤아리며, 장례의 모든 절차를 품격 있고 정성스럽게 함께하겠습니다.";
  const heroImg = settings.heroImageUrl || HERO_IMAGE;

  const slotStyle = (id: string) =>
    buildCmsSlotStyle(getSlotStyle(settings.slotStyles, id), { paddingBg: true });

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

  return (
    <CmsEditorStage
      preview={
        <div className="cms-preview-surface">
          <section className="rd-hero admin-visual-hero">
            <CmsEditableSlot
              slotId="heroImage"
              selected={activeSlotId === "heroImage"}
              onSelect={setActiveSlotId}
              className="cms-slot-hero-image"
              as="div"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="rd-hero-img"
                src={heroImg}
                alt="메인 홈 히어로 미리보기"
              />
            </CmsEditableSlot>
            <div
              className={slotClass("heroMask", "rd-hero-mask")}
              data-slot="heroMask"
              role="button"
              tabIndex={0}
              style={buildHeroMaskStyle({
                heroMaskColor: settings.heroMaskColor,
                heroMaskOpacity: settings.heroMaskOpacity,
                heroMaskEnd: settings.heroMaskEnd,
              })}
              onClick={selectSlot("heroMask")}
              onKeyDown={slotKeyDown("heroMask")}
            />
            <div className="cms-slot-hero-actions">
              <button
                type="button"
                className={`cms-slot-hero-image-btn${activeSlotId === "heroImage" ? " is-selected" : ""}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveSlotId("heroImage");
                }}
              >
                배경 이미지
              </button>
              <button
                type="button"
                className={`cms-slot-hero-image-btn${activeSlotId === "heroMask" ? " is-selected" : ""}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveSlotId("heroMask");
                }}
              >
                그라데이션
              </button>
            </div>
            <div className="site-container rd-hero-inner">
              <CmsEditableSlot
                slotId="heroCopy"
                selected={activeSlotId === "heroCopy"}
                onSelect={setActiveSlotId}
                className="rd-hero-copy"
                as="div"
              >
                <div style={copyStyle}>
                  <p
                    className={slotClass("heroEyebrow", "rd-eyebrow")}
                    data-slot="heroEyebrow"
                    role="button"
                    tabIndex={0}
                    style={slotStyle("heroEyebrow")}
                    onClick={selectSlot("heroEyebrow")}
                    onKeyDown={slotKeyDown("heroEyebrow")}
                  >
                    {eyebrow}
                  </p>
                  <h1
                    className={slotClass("heroTitle", "rd-hero-title")}
                    data-slot="heroTitle"
                    role="button"
                    tabIndex={0}
                    style={{
                      whiteSpace: "pre-line",
                      ...slotStyle("heroTitle"),
                    }}
                    onClick={selectSlot("heroTitle")}
                    onKeyDown={slotKeyDown("heroTitle")}
                  >
                    {heroTitleIsDefault ? (
                      <>
                        <strong className="rd-hero-title-strong">
                          깊은 슬픔 곁에
                        </strong>
                        <br />
                        <span className="rd-hero-title-light">
                          따뜻한 위로가{" "}
                        </span>
                        <strong className="rd-hero-title-strong">
                          되겠습니다
                        </strong>
                      </>
                    ) : (
                      heroTitle
                    )}
                  </h1>
                  <p
                    className={slotClass("heroSubtitle", "rd-hero-text")}
                    data-slot="heroSubtitle"
                    role="button"
                    tabIndex={0}
                    style={slotStyle("heroSubtitle")}
                    onClick={selectSlot("heroSubtitle")}
                    onKeyDown={slotKeyDown("heroSubtitle")}
                  >
                    {subtitle}
                  </p>
                  <div className="rd-hero-cta">
                    <span className="rd-btn-primary">빈소 현황 확인 →</span>
                    <span
                      className={slotClass("phone", "rd-btn-ghost")}
                      data-slot="phone"
                      role="button"
                      tabIndex={0}
                      style={slotStyle("phone")}
                      onClick={selectSlot("phone")}
                      onKeyDown={slotKeyDown("phone")}
                    >
                      ☎ {phone}
                    </span>
                  </div>
                  <div className="rd-hero-points">
                    <span className="rd-hero-point">
                      <span className="rd-hero-point-icon" aria-hidden>
                        ⏱
                      </span>
                      24시간 연중무휴
                    </span>
                    <span className="rd-hero-point">
                      <span className="rd-hero-point-icon" aria-hidden>
                        🚗
                      </span>
                      고인 이송 지원
                    </span>
                    <span className="rd-hero-point">
                      <span className="rd-hero-point-icon" aria-hidden>
                        ♥
                      </span>
                      전문 장례지도사 상담
                    </span>
                  </div>
                </div>
              </CmsEditableSlot>
              <div
                className={slotClass("consultCard", "rd-consult admin-visual-consult")}
                data-slot="consultCard"
                role="button"
                tabIndex={0}
                style={(() => {
                  const { padding, borderRadius, ...cardStyle } =
                    slotStyle("consultCard");
                  void padding;
                  void borderRadius;
                  return cardStyle;
                })()}
                onClick={selectSlot("consultCard")}
                onKeyDown={slotKeyDown("consultCard")}
              >
                <p
                  className={slotClass("consultLabel", "rd-label")}
                  data-slot="consultLabel"
                  role="button"
                  tabIndex={0}
                  style={slotStyle("consultLabel")}
                  onClick={selectSlot("consultLabel")}
                  onKeyDown={slotKeyDown("consultLabel")}
                >
                  {settings.consultLabel}
                </p>
                <h2
                  className={slotClass("consultTitle", "")}
                  data-slot="consultTitle"
                  role="button"
                  tabIndex={0}
                  style={slotStyle("consultTitle")}
                  onClick={selectSlot("consultTitle")}
                  onKeyDown={slotKeyDown("consultTitle")}
                >
                  {settings.consultTitle}
                </h2>
                <p
                  className={slotClass("consultLead", "rd-consult-lead")}
                  data-slot="consultLead"
                  role="button"
                  tabIndex={0}
                  style={slotStyle("consultLead")}
                  onClick={selectSlot("consultLead")}
                  onKeyDown={slotKeyDown("consultLead")}
                >
                  {settings.consultLead}
                </p>
                <div className="admin-visual-consult-fields">
                  <div className="admin-visual-consult-row">
                    <span className="admin-visual-consult-label">이름</span>
                    <span
                      className={slotClass("consultName", "admin-visual-consult-input")}
                      data-slot="consultName"
                      role="button"
                      tabIndex={0}
                      style={slotStyle("consultName")}
                      onClick={selectSlot("consultName")}
                      onKeyDown={slotKeyDown("consultName")}
                    />
                  </div>
                  <div className="admin-visual-consult-row">
                    <span className="admin-visual-consult-label">연락처</span>
                    <span
                      className={slotClass("consultPhone", "admin-visual-consult-input")}
                      data-slot="consultPhone"
                      role="button"
                      tabIndex={0}
                      style={slotStyle("consultPhone")}
                      onClick={selectSlot("consultPhone")}
                      onKeyDown={slotKeyDown("consultPhone")}
                    />
                  </div>
                  <div className="admin-visual-consult-agree" aria-hidden="true">
                    <span className="admin-visual-consult-check" />
                    <span>상담을 위한 개인정보 수집 및 이용에 동의합니다.</span>
                  </div>
                  <button
                    type="button"
                    className={slotClass("consultSubmit", "admin-visual-consult-submit")}
                    data-slot="consultSubmit"
                    style={{ textAlign: "center", ...slotStyle("consultSubmit") }}
                    onClick={selectSlot("consultSubmit")}
                  >
                    {settings.consultSubmit} ➜
                  </button>
                </div>
              </div>
            </div>
          </section>
          <p
            style={{
              margin: "1rem 1.25rem 1.5rem",
              color: "var(--rd-text-muted)",
              fontSize: "0.9rem",
            }}
          >
            장례식장안내·시설안내·이용안내·빈소현황·오시는길은 각 메뉴에서 편집합니다.
          </p>
        </div>
      }
      panel={
        <CmsSlotPanel
          pathLabel={slotPath("home", activeSlotId)}
          slots={HOME_CMS_SLOTS}
          activeSlotId={activeSlotId}
          onSelectSlot={setActiveSlotId}
          slotStyles={settings.slotStyles}
          onSlotStylesChange={(slotStyles) =>
            setSettings((s) => ({ ...s, slotStyles }))
          }
          textValue={fieldText(activeSlotId)}
          onTextChange={(v) => setFieldText(activeSlotId, v)}
          imageUrl={settings.heroImageUrl}
          onImageUrlChange={(url) => {
            setSettings((s) => ({ ...s, heroImageUrl: url }));
            setPendingSave(true);
            notify(
              "이미지가 선택되었습니다. 아래 「저장」을 눌러야 반영됩니다."
            );
          }}
          blockStyle={blockStyle}
          onBlockStyleChange={(next) =>
            setSettings((s) => ({
              ...s,
              fontFamily: next.fontFamily ?? s.fontFamily,
              fontSizePercent: next.fontSizePercent ?? s.fontSizePercent,
              textColor: next.textColor ?? s.textColor,
              backgroundColor: next.backgroundColor ?? s.backgroundColor,
              emphasis: next.emphasis ?? s.emphasis,
              heroMaskColor: next.heroMaskColor ?? s.heroMaskColor,
              heroMaskOpacity: next.heroMaskOpacity ?? s.heroMaskOpacity,
              heroMaskEnd: next.heroMaskEnd ?? s.heroMaskEnd,
            }))
          }
          onSave={save}
          saving={loading}
          message={message}
          messageError={messageError}
          pendingSave={pendingSave}
        />
      }
    />
  );
}
