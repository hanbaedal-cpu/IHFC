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
import {
  ABOUT_IMAGE,
  FACILITIES,
  GUIDE_STEPS,
  HERO_IMAGE,
} from "@/lib/site-content";
import {
  CmsFacilityPanel,
  type FacilityCard,
} from "@/components/admin/cms/CmsFacilityPanel";
import { CmsGuidePanel, type GuideCard } from "@/components/admin/cms/CmsGuidePanel";
import {
  CmsLocationPanel,
  LOCATION_FIELD_DEFS,
  LOCATION_FIELD_IDS,
  displayLocValue,
  type LocationFieldId,
} from "@/components/admin/cms/CmsLocationPanel";
import { SiteFooter } from "@/components/home/SiteFooter";
import { CopyAddressButton } from "@/components/home/CopyAddressButton";
import { googleMapsUrls } from "@/lib/i18n/location-display";
import { t } from "@/lib/i18n/dictionaries";
import {
  buildHeroMaskStyle,
  buildVisualStyle,
  pickVisualStyle,
  type FontFamily,
} from "@/lib/visual-style";

const GUIDE_ICONS = ["☎", "🏥", "♥", "🚗", "⚱"];

type Settings = {
  siteName: string;
  address: string;
  phone: string;
  hospitalPhone: string;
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
  aboutTitle: string;
  aboutBody: string;
  aboutImageUrl: string;
  locationMapUrl: string;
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
} & Record<LocationFieldId, string>;

const empty: Settings = {
  ...Object.fromEntries(LOCATION_FIELD_IDS.map((id) => [id, ""])) as Record<
    LocationFieldId,
    string
  >,
  siteName: "",
  address: "",
  phone: "",
  hospitalPhone: "",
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
  aboutTitle: "",
  aboutBody: "",
  aboutImageUrl: "",
  locationMapUrl: "",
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

  function notify(text: string, isError = false) {
    setMessage(text);
    setMessageError(isError);
  }
  const [loading, setLoading] = useState(false);
  const [facilities, setFacilities] = useState<FacilityCard[]>([]);
  const [facIndex, setFacIndex] = useState(0);
  const [guideSteps, setGuideSteps] = useState<GuideCard[]>([]);
  const [guideIndex, setGuideIndex] = useState(0);
  const facilityMode = activeSlotId.startsWith("facility:");
  const guideMode = activeSlotId.startsWith("guide:");
  const locationMode = activeSlotId === "location";

  async function loadFacilities() {
    const res = await fetch("/api/facilities");
    const data = await res.json();
    setFacilities(
      Array.isArray(data.items) && data.items.length
        ? data.items
        : (FACILITIES as unknown as FacilityCard[]).map((f) => ({ ...f }))
    );
  }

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
      {
        meta: `${String(list.length + 1).padStart(2, "0")} · 새 단계`,
        title: "새 단계",
        items: [],
      },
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

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((data) => {
        const raw = data.settings || {};
        const next: Settings = {
          ...empty,
          siteName: raw.siteName || "",
          address: raw.address || "",
          phone: raw.phone || "",
          hospitalPhone: raw.hospitalPhone || "",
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
          aboutTitle: raw.aboutTitle || "",
          aboutBody: raw.aboutBody || "",
          aboutImageUrl: raw.aboutImageUrl || "",
          locationMapUrl: raw.locationMapUrl || "",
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
        };
        for (const def of LOCATION_FIELD_DEFS) {
          next[def.id] = String(raw[def.id] ?? "");
        }
        setSettings(next);
        if (next.phone) {
          /* 전화번호는 히어로 버튼 미리보기에 그대로 표시 */
        }
      })
      .finally(() => {
        loadFacilities();
        loadGuideSteps();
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
          aboutTitle: settings.aboutTitle,
          aboutBody: settings.aboutBody,
          aboutImageUrl: settings.aboutImageUrl,
          locationMapUrl: settings.locationMapUrl,
          ...Object.fromEntries(
            LOCATION_FIELD_DEFS.map((def) => [def.id, settings[def.id] ?? ""])
          ),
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

  // 편집 영역(서브문구/제목/설명/전화) 각각에 실선 선택 표시를 붙이기 위한 공통 props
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
            {/* 배경 이미지·그라데이션은 텍스트/카드에 덮여 클릭 선택이 어려워 전용 버튼을 둡니다 */}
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

          {/* 장례식장안내 — 공개 홈페이지와 동일 구조 */}
          <section id="about" className="rd-section rd-about admin-visual-section">
            <div className="rd-wrap rd-about-grid">
              <CmsEditableSlot
                slotId="aboutImage"
                selected={activeSlotId === "aboutImage"}
                onSelect={setActiveSlotId}
                className="rd-about-photo"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={settings.aboutImageUrl || ABOUT_IMAGE}
                  alt="장례식장안내 사진 미리보기"
                />
              </CmsEditableSlot>
              <div>
                <p className="rd-label">{t("ko", "about.label")}</p>
                <h2
                  className={slotClass("aboutTitle", "rd-title")}
                  data-slot="aboutTitle"
                  role="button"
                  tabIndex={0}
                  style={slotStyle("aboutTitle")}
                  onClick={selectSlot("aboutTitle")}
                  onKeyDown={slotKeyDown("aboutTitle")}
                >
                  {settings.aboutTitle ||
                    "공공의료기관의 신뢰로 정직하고 투명하게 모십니다"}
                </h2>
                <p
                  className={slotClass("aboutBody", "rd-lead")}
                  data-slot="aboutBody"
                  role="button"
                  tabIndex={0}
                  style={slotStyle("aboutBody")}
                  onClick={selectSlot("aboutBody")}
                  onKeyDown={slotKeyDown("aboutBody")}
                >
                  {settings.aboutBody ||
                    "근로복지공단 인천병원 장례식장은 합리적인 요금과 투명한 운영을 원칙으로 합니다."}
                </p>
                <div className="rd-about-stats">
                  <div className="rd-about-stat">
                    <strong>24h</strong>
                    <span>{t("ko", "about.stat1")}</span>
                  </div>
                  <div className="rd-about-stat">
                    <strong>4</strong>
                    <span>{t("ko", "about.stat2")}</span>
                  </div>
                  <div className="rd-about-stat">
                    <strong>100%</strong>
                    <span>{t("ko", "about.stat3")}</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 시설안내 — 공개 홈페이지와 동일 구조 */}
          <section id="facilities" className="rd-section rd-facilities admin-visual-section">
            <div className="rd-wrap">
              <p className="rd-label">{t("ko", "facilities.label")}</p>
              <h2 className="rd-title">{t("ko", "facilities.title")}</h2>
              <p className="rd-lead" style={{ marginInline: "auto", maxWidth: "40rem" }}>
                {t("ko", "facilities.lead")}
              </p>
              <p style={{ marginTop: "0.5rem", color: "var(--rd-text-muted)", fontSize: "0.86rem" }}>
                {t("ko", "facilities.click")}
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
            </div>
          </section>

          {/* 이용안내 — 공개 홈페이지와 동일 구조 */}
          <section id="guide" className="rd-section rd-guide admin-visual-section">
            <div className="rd-guide-inner">
              <p className="rd-label">{t("ko", "guide.label")}</p>
              <h2 className="rd-title">{t("ko", "guide.title")}</h2>
              <p className="rd-lead">{t("ko", "guide.lead")}</p>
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
                        <h3>{step.title}</h3>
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
                <a
                  href={`tel:${phone.replace(/\D/g, "")}`}
                  onClick={(e) => e.preventDefault()}
                >
                  ☎ {phone}
                </a>
              </div>
            </div>
          </section>

          {/* 빈소현황 — 실시간 데이터이므로 구조만 안내 */}
          <section id="status" className="rd-section rd-status admin-visual-section">
            <div className="rd-status-inner">
              <p className="rd-status-note">
                ⓘ 빈소현황 표는 실시간 데이터입니다. 업무관리 › 빈소현황에서 관리합니다.
              </p>
            </div>
          </section>

          {/* 오시는길 — 공개 홈페이지와 동일 구조 */}
          <section id="location" className="loc-page admin-visual-section">
            <div
              className={`loc-wrap cms-editable-slot${locationMode ? " is-selected" : ""}`}
              data-slot="location"
              role="button"
              tabIndex={0}
              onClick={(e) => {
                e.stopPropagation();
                setActiveSlotId("location");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setActiveSlotId("location");
                }
              }}
            >
              <div className="loc-head">
                <div>
                  <p className="loc-label">{displayLocValue(settings, "locLabel")}</p>
                  <h2 className="loc-title">{displayLocValue(settings, "locTitle")}</h2>
                  <p className="loc-lead">{displayLocValue(settings, "locLead")}</p>
                </div>
                <a className="loc-consult" href={`tel:${phone.replace(/\D/g, "")}`} onClick={(e) => e.preventDefault()}>
                  ☎ {displayLocValue(settings, "locConsultLabel")} {phone}
                </a>
              </div>
              <div className="loc-main">
                <div className="loc-address">
                  <div>
                    <p className="loc-address-label">{displayLocValue(settings, "locAddressLabel")}</p>
                    <h3 className="loc-address-title">{settings.siteName || "근로복지공단 인천병원 장례식장"}</h3>
                    <div className="loc-rows">
                      <div className="loc-row">
                        <span className="loc-row-icon">📍</span>
                        <p className="loc-row-text">
                          {displayLocValue(settings, "locAddressLine1")}
                          <br />
                          {displayLocValue(settings, "locAddressLine2")}
                          <span className="loc-row-muted">
                            {displayLocValue(settings, "locZip")} 21417
                          </span>
                        </p>
                      </div>
                      <div className="loc-row">
                        <span className="loc-row-icon">☎</span>
                        <p className="loc-row-text">
                          {displayLocValue(settings, "locHallPhone")} {phone}
                          <span className="loc-row-muted">
                            {displayLocValue(settings, "locHospitalPhone")}{" "}
                            {settings.hospitalPhone || "032-500-0114"}
                          </span>
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="loc-actions">
                    <CopyAddressButton
                      address={settings.address || ""}
                      label={displayLocValue(settings, "locCopyLabel")}
                      doneLabel={t("ko", "location.copied")}
                      className="loc-copy-btn"
                    />
                    <a className="loc-call-btn" href={`tel:${phone.replace(/\D/g, "")}`} onClick={(e) => e.preventDefault()}>
                      ☎ {displayLocValue(settings, "locCallLabel")}
                    </a>
                  </div>
                </div>
                <div className="loc-map">
                  <iframe
                    className="loc-map-frame"
                    title="근로복지공단 인천병원 지도"
                    src={googleMapsUrls("ko").embed}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
              </div>
              <div className="loc-transport">
                {(
                  [
                    { key: "subway", title: "locSubwayTitle", lines: ["locSubwayL1", "locSubwayL2"], icon: t("ko", "transport.icon.subway") },
                    { key: "bus", title: "locBusTitle", lines: ["locBusL1", "locBusL2", "locBusL3"], icon: t("ko", "transport.icon.bus") },
                    { key: "car", title: "locCarTitle", lines: ["locCarL1", "locCarL2"], icon: t("ko", "transport.icon.car") },
                    { key: "parking", title: "locParkingTitle", lines: ["locParkingL1", "locParkingL2"], icon: "P" },
                  ] as const
                ).map((item) => (
                  <article key={item.key} className="loc-card">
                    <div className="loc-card-icon">{item.icon}</div>
                    <h3 className="loc-card-title">{displayLocValue(settings, item.title)}</h3>
                    <ul className="loc-card-list">
                      {item.lines.map((field) => (
                        <li key={field}>
                          <span className="loc-dot" />
                          <span>{displayLocValue(settings, field)}</span>
                        </li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>
              <div className="loc-foot">
                <p className="loc-note">
                  <span aria-hidden>ⓘ</span>
                  {displayLocValue(settings, "locNote")}
                </p>
                <a href={`tel:${phone.replace(/\D/g, "")}`} className="loc-inquiry" onClick={(e) => e.preventDefault()}>
                  → {displayLocValue(settings, "locInquiry")}
                </a>
              </div>
            </div>
          </section>

          <SiteFooter
            siteName={settings.siteName || "근로복지공단 인천병원 장례식장"}
            address={settings.address || ""}
            phone={phone}
            locale="ko"
          />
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
            onBack={() => setActiveSlotId("heroTitle")}
            onSave={save}
            saving={loading}
            message={message}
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
            onBack={() => setActiveSlotId("heroTitle")}
            onSave={save}
            saving={loading}
            message={message}
          />
        ) : locationMode ? (
          <CmsLocationPanel
            values={settings}
            mapImageUrl={settings.locationMapUrl}
            onChange={(field, value) =>
              setSettings((s) => ({ ...s, [field]: value }))
            }
            onMapImageChange={(url) =>
              setSettings((s) => ({ ...s, locationMapUrl: url }))
            }
            onBack={() => setActiveSlotId("heroTitle")}
            onSave={save}
            saving={loading}
            message={message}
          />
        ) : (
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
          imageUrl={activeSlotId === "aboutImage" ? settings.aboutImageUrl : settings.heroImageUrl}
          onImageUrlChange={(url) => {
            setSettings((s) =>
              activeSlotId === "aboutImage"
                ? { ...s, aboutImageUrl: url }
                : { ...s, heroImageUrl: url }
            );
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
        )
      }
    />
  );
}