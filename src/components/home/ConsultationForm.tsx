"use client";

import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n/types";

type Labels = {
  label?: string;
  title: string;
  lead: string;
  name: string;
  phone: string;
  nameLabel?: string;
  phoneLabel?: string;
  agree: string;
  submit: string;
  submitting: string;
  success: string;
  fail: string;
  emergency?: string;
  callPlease?: string;
};

/** 전화번호 자동 하이픈 포맷: 010-1234-5678 (3-4-4, 최대 11자리) */
function formatPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 7) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
  return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`;
}

export function ConsultationForm({
  phone = "032-500-0444",
  locale = "ko",
  labels,
  style,
  styles,
}: {
  phone?: string;
  locale?: Locale;
  labels: Labels;
  style?: React.CSSProperties;
  styles?: {
    label?: React.CSSProperties;
    title?: React.CSSProperties;
    lead?: React.CSSProperties;
    name?: React.CSSProperties;
    phone?: React.CSSProperties;
    submit?: React.CSSProperties;
  };
}) {
  const [name, setName] = useState("");
  const [phoneValue, setPhoneValue] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );
  const [loading, setLoading] = useState(false);
  const tel = phone.replace(/\D/g, "");

  useEffect(() => {
    if (message?.type !== "ok") return;
    const timer = window.setTimeout(() => {
      setMessage(null);
      setName("");
      setPhoneValue("");
      setAgreed(false);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [message]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    setLoading(true);
    try {
      const res = await fetch("/api/consultations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone: phoneValue, privacyAgreed: agreed }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || labels.fail);
      setMessage({ type: "ok", text: labels.success });
      setName("");
      setPhoneValue("");
      setAgreed(false);
    } catch (error) {
      setMessage({
        type: "err",
        text: error instanceof Error ? error.message : labels.fail,
      });
    } finally {
      setLoading(false);
    }
  }

  const submitLabel = labels.submit.replace(/→|➜/g, "").trim();

  return (
    <div className="rd-consult" style={style}>
      <p className="rd-label" style={styles?.label}>
        {labels.label || "24H CONSULTATION"}
      </p>
      <h2 style={styles?.title}>{labels.title}</h2>
      <p className="rd-consult-lead" style={styles?.lead}>
        {labels.lead}
      </p>
      {message && (
        <div
          className={`msg ${message.type} rd-consult-msg`}
          style={{ marginTop: "0.8rem" }}
        >
          {message.text.split("\n").map((line) => (
            <p key={line} className="rd-consult-msg-line">
              {line}
            </p>
          ))}
        </div>
      )}
      <form onSubmit={onSubmit}>
        <div className="rd-consult-row">
          <label className="sr-only" htmlFor="rd-consult-name">
            {labels.nameLabel || labels.name || "이름"}
          </label>
          <input
            id="rd-consult-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-label={labels.nameLabel || labels.name || "이름"}
            placeholder={labels.name || "이름"}
            required
            maxLength={50}
            type="text"
            style={styles?.name}
          />
        </div>
        <div className="rd-consult-row">
          <label className="sr-only" htmlFor="rd-consult-phone">
            {labels.phoneLabel || "연락처"}
          </label>
          <input
            id="rd-consult-phone"
            value={phoneValue}
            onChange={(e) => setPhoneValue(formatPhone(e.target.value))}
            aria-label={labels.phoneLabel || "연락처"}
            placeholder={labels.phone || "연락처 010-0000-0000"}
            required
            inputMode="numeric"
            type="tel"
            style={styles?.phone}
          />
        </div>
        <label className="rd-consult-agree">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            required
          />
          <span>{labels.agree}</span>
        </label>
        <button
          type="submit"
          className="rd-consult-submit"
          disabled={loading}
          style={styles?.submit}
        >
          {loading ? labels.submitting : `${submitLabel} →`}
        </button>
      </form>
      {(labels.emergency || labels.callPlease) && (
        <p className="rd-consult-hint">
          {labels.emergency || "긴급한 경우"}{" "}
          <a href={`tel:${tel}`}>{phone}</a>
          {labels.callPlease || "로 전화해 주세요."}
        </p>
      )}
      <span className="sr-only">{locale}</span>
    </div>
  );
}
