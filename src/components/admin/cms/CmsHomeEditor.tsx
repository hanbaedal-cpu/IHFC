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
  buildVisualStyle,
  pickVisualStyle,
  type FontFamily,
} from "@/lib/visual-style";

type Settings = {
  siteName: string;
  phone: string;
  hospitalPhone: string;
  address: string;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  notice: string;
  aboutTitle: string;
  aboutBody: string;
  heroImageUrl: string;
  fontFamily: FontFamily;
  fontSize: string;
  textColor: string;
  backgroundColor: string;
  fontSizePercent: number;
  slotStyles: Record<string, CmsSlotStyle>;
};

const empty: Settings = {
  siteName: "",
  phone: "",
  hospitalPhone: "",
  address: "",
  heroEyebrow: "",
  heroTitle: "",
  heroSubtitle: "",
  notice: "",
  aboutTitle: "",
  aboutBody: "",
  heroImageUrl: "",
  fontFamily: "noto-sans",
  fontSize: "md",
  textColor: "",
  backgroundColor: "",
  fontSizePercent: 100,
  slotStyles: {},
};

export function CmsHomeEditor() {
  const [settings, setSettings] = useState<Settings>(empty);
  const [activeSlotId, setActiveSlotId] = useState("heroTitle");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((data) => {
        const raw = data.settings || {};
        setSettings({
          ...empty,
          ...raw,
          slotStyles: pickSlotStyles(raw as Record<string, unknown>),
          fontSizePercent:
            typeof raw.fontSizePercent === "number" ? raw.fontSizePercent : 100,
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
    setMessage("");
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    setLoading(false);
    setMessage(res.ok ? "저장되었습니다." : "저장에 실패했습니다.");
  }

  const phone = settings.phone || "032-500-0444";
  const eyebrow = settings.heroEyebrow || "마지막 순간까지 정성을 다합니다";
  const heroTitle =
    settings.heroTitle || "깊은 슬픔 곁에\n따뜻한 위로가 되겠습니다";
  const subtitle =
    settings.heroSubtitle ||
    "유가족의 마음을 먼저 헤아리며, 장례의 모든 절차를 품격 있고 정성스럽게 함께하겠습니다.";
  const heroImg = settings.heroImageUrl || HERO_IMAGE;

  const slotStyle = (id: string) =>
    buildCmsSlotStyle(getSlotStyle(settings.slotStyles, id), { paddingBg: true });

  return (
    <CmsEditorStage
      preview={
        <div className="cms-preview-surface">
          {settings.notice ? (
            <CmsEditableSlot
              slotId="notice"
              selected={activeSlotId === "notice"}
              onSelect={setActiveSlotId}
              className="admin-visual-notice cms-preview-notice"
            >
              {settings.notice}
            </CmsEditableSlot>
          ) : (
            <CmsEditableSlot
              slotId="notice"
              selected={activeSlotId === "notice"}
              onSelect={setActiveSlotId}
              className="cms-preview-notice cms-preview-notice-placeholder"
            >
              상단 안내 문구 (클릭하여 편집)
            </CmsEditableSlot>
          )}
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
            <div className="rd-hero-mask" />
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
                    className="rd-eyebrow"
                    style={slotStyle("heroEyebrow")}
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveSlotId("heroEyebrow");
                    }}
                  >
                    {eyebrow}
                  </p>
                  <h2
                    className="rd-hero-title"
                    style={{
                      whiteSpace: "pre-line",
                      ...slotStyle("heroTitle"),
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveSlotId("heroTitle");
                    }}
                  >
                    {heroTitle}
                  </h2>
                  <p
                    className="rd-hero-text"
                    style={slotStyle("heroSubtitle")}
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveSlotId("heroSubtitle");
                    }}
                  >
                    {subtitle}
                  </p>
                  <div className="rd-hero-cta">
                    <span className="rd-btn-primary">빈소 현황 확인 →</span>
                    <span
                      className="rd-btn-ghost"
                      style={slotStyle("phone")}
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveSlotId("phone");
                      }}
                    >
                      ☎ {phone}
                    </span>
                  </div>
                </div>
              </CmsEditableSlot>
              <div className="rd-consult admin-visual-consult">
                <p className="rd-label">24H CONSULTATION</p>
                <h2>빠른 상담 신청</h2>
                <p className="rd-consult-lead">
                  남겨주신 연락처로 전문 장례지도사가 안내해 드립니다.
                </p>
              </div>
            </div>
          </section>
          <section className="rd-section admin-visual-section cms-preview-about">
            <div className="rd-wrap rd-about-grid">
              <div className="rd-about-photo cms-preview-about-photo" />
              <AboutPreviewBlock
                settings={settings}
                activeSlotId={activeSlotId}
                setActiveSlotId={setActiveSlotId}
                slotStyle={slotStyle}
              />
            </div>
          </section>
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
          onImageUrlChange={(url) =>
            setSettings((s) => ({ ...s, heroImageUrl: url }))
          }
          blockStyle={blockStyle}
          onBlockStyleChange={(next) =>
            setSettings((s) => ({
              ...s,
              fontFamily: next.fontFamily ?? s.fontFamily,
              fontSizePercent: next.fontSizePercent ?? s.fontSizePercent,
              textColor: next.textColor ?? s.textColor,
              backgroundColor: next.backgroundColor ?? s.backgroundColor,
            }))
          }
          onSave={save}
          saving={loading}
          message={message}
        />
      }
    />
  );
}

function AboutPreviewBlock({
  settings,
  activeSlotId,
  setActiveSlotId,
  slotStyle,
}: {
  settings: Settings;
  activeSlotId: string;
  setActiveSlotId: (id: string) => void;
  slotStyle: (id: string) => React.CSSProperties;
}) {
  const aboutTitle =
    settings.aboutTitle ||
    "공공의료기관의 신뢰로 정직하고 투명하게 모십니다";
  const aboutBody =
    settings.aboutBody ||
    "근로복지공단 인천병원 장례식장은 합리적인 요금과 투명한 운영을 원칙으로 합니다.";

  return (
    <div>
      <p className="rd-label">ABOUT</p>
      <CmsEditableSlot
        slotId="aboutTitle"
        selected={activeSlotId === "aboutTitle"}
        onSelect={setActiveSlotId}
        as="div"
      >
        <h2 className="rd-title" style={slotStyle("aboutTitle")}>
          {aboutTitle}
        </h2>
      </CmsEditableSlot>
      <CmsEditableSlot
        slotId="aboutBody"
        selected={activeSlotId === "aboutBody"}
        onSelect={setActiveSlotId}
        as="div"
      >
        <p className="rd-lead" style={slotStyle("aboutBody")}>
          {aboutBody}
        </p>
      </CmsEditableSlot>
    </div>
  );
}