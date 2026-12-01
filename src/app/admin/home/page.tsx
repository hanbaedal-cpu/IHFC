"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { VisualStyleToolbar } from "@/components/admin/VisualStyleToolbar";
import { HERO_IMAGE } from "@/lib/site-content";
import {
  buildVisualStyle,
  pickVisualStyle,
  type VisualStyle,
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
  fontFamily: VisualStyle["fontFamily"];
  fontSize: VisualStyle["fontSize"];
  textColor: string;
  backgroundColor: string;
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
};

export default function AdminHomePage() {
  const [settings, setSettings] = useState<Settings>(empty);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((data) => setSettings({ ...empty, ...data.settings }));
  }, []);

  const visual = useMemo(
    () => pickVisualStyle(settings as unknown as Record<string, unknown>),
    [settings]
  );

  const copyStyle = useMemo(() => {
    const base = buildVisualStyle(visual);
    if (visual.backgroundColor) {
      base.padding = "1rem 1.15rem";
      base.borderRadius = "0.65rem";
    }
    return base;
  }, [visual]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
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

  function field(key: keyof Settings, label: string, multiline = false) {
    const common = {
      value: settings[key],
      onChange: (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
      ) => setSettings((s) => ({ ...s, [key]: e.target.value })),
    };
    return (
      <div className="field" key={key}>
        <label>{label}</label>
        {multiline ? <textarea rows={4} {...common} /> : <input {...common} />}
      </div>
    );
  }

  function updateVisual(next: VisualStyle) {
    setSettings((s) => ({
      ...s,
      fontFamily: next.fontFamily,
      fontSize: next.fontSize,
      textColor: next.textColor,
      backgroundColor: next.backgroundColor,
      heroImageUrl: next.imageUrl,
    }));
  }

  const phone = settings.phone || "032-500-0444";
  const eyebrow = settings.heroEyebrow || "마지막 순간까지 정성을 다합니다";
  const heroTitle =
    settings.heroTitle ||
    "깊은 슬픔 곁에\n따뜻한 위로가 되겠습니다";
  const subtitle =
    settings.heroSubtitle ||
    "유가족의 마음을 먼저 헤아리며, 장례의 모든 절차를 품격 있고 정성스럽게 함께하겠습니다.";
  const heroImg = settings.heroImageUrl || HERO_IMAGE;

  return (
    <div className="admin-visual-page">
      <div className="admin-visual-head">
        <div>
          <h1>메인 홈</h1>
          <p>홈페이지와 동일한 히어로 화면으로 미리보며 수정합니다.</p>
        </div>
        <div className="inline-actions">
          <Link className="btn btn-ghost" href="/admin/sns">
            SNS
          </Link>
          <Link className="btn btn-ghost" href="/admin/popups">
            팝업
          </Link>
          <Link className="btn btn-ghost" href="/" target="_blank">
            실제 페이지
          </Link>
        </div>
      </div>

      <section className="rd-hero admin-visual-hero">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="rd-hero-img"
          src={heroImg}
          alt="메인 홈 히어로 미리보기"
        />
        <div className="rd-hero-mask" />
        <div className="site-container rd-hero-inner">
          <div className="rd-hero-copy" style={copyStyle}>
            <p className="rd-eyebrow">{eyebrow}</p>
            <h2 className="rd-hero-title" style={{ whiteSpace: "pre-line" }}>
              {heroTitle}
            </h2>
            <p className="rd-hero-text">{subtitle}</p>
            <div className="rd-hero-cta">
              <span className="rd-btn-primary">빈소 현황 확인 →</span>
              <span className="rd-btn-ghost">☎ {phone}</span>
            </div>
            <div className="rd-hero-points">
              <span>⏱ 24시간 연중무휴</span>
              <span>🚗 고인 이송 지원</span>
              <span>♥ 전문 장례지도사 상담</span>
            </div>
          </div>
          <div className="rd-consult admin-visual-consult">
            <p className="rd-label">24H CONSULTATION</p>
            <h2>빠른 상담 신청</h2>
            <p className="rd-consult-lead">
              남겨주신 연락처로 전문 장례지도사가 안내해 드립니다.
            </p>
            <div className="admin-visual-consult-fields">
              <span>이름</span>
              <span>연락처 010-0000-0000</span>
              <span className="rd-btn-primary" style={{ textAlign: "center" }}>
                상담 신청하기 →
              </span>
            </div>
          </div>
        </div>
      </section>

      {settings.notice && (
        <p className="admin-visual-notice">상단 안내문: {settings.notice}</p>
      )}

      <VisualStyleToolbar
        value={{ ...visual, imageUrl: settings.heroImageUrl }}
        onChange={updateVisual}
        imageLabel="히어로 이미지 URL"
      />

      <form className="panel" onSubmit={save}>
        {message && <div className="msg ok">{message}</div>}
        {field("siteName", "사이트명")}
        {field("notice", "상단 안내 문구")}
        {field("heroEyebrow", "히어로 서브문구")}
        {field("heroTitle", "히어로 제목", true)}
        {field("heroSubtitle", "히어로 설명", true)}
        {field("aboutTitle", "소개 제목")}
        {field("aboutBody", "소개 본문", true)}
        {field("phone", "장례식장 전화")}
        {field("hospitalPhone", "병원 전화")}
        {field("address", "주소", true)}
        <button className="btn btn-primary" disabled={loading}>
          {loading ? "저장 중..." : "저장"}
        </button>
      </form>
    </div>
  );
}