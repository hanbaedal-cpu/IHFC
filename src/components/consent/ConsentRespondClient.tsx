"use client";

import { useState } from "react";
import type { AdConsentStatus } from "@/lib/ad-consent";

export function ConsentRespondClient({
  token,
  initialStatus,
  sitePhone,
}: {
  token: string;
  initialStatus: AdConsentStatus;
  sitePhone: string;
}) {
  const [status, setStatus] = useState<AdConsentStatus>(initialStatus);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  async function respond(action: "agree" | "decline") {
    setSaving(true);
    setMessage("");
    setError(false);
    try {
      const res = await fetch("/api/ad-consent/respond", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, action }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(true);
        setMessage(data?.error || "처리에 실패했습니다.");
        return;
      }
      setStatus(action === "agree" ? "agreed" : "declined");
      setMessage(data?.message || "처리되었습니다.");
    } catch {
      setError(true);
      setMessage("네트워크 오류가 발생했습니다. 다시 시도해 주세요.");
    } finally {
      setSaving(false);
    }
  }

  if (status === "agreed") {
    return (
      <div className="consent-result is-ok">
        <p>광고성 문자 수신에 <strong>동의</strong>하셨습니다.</p>
        <p className="consent-phone">문의 {sitePhone}</p>
      </div>
    );
  }

  if (status === "declined") {
    return (
      <div className="consent-result">
        <p>광고성 문자 수신을 <strong>거부</strong> 처리했습니다.</p>
        <p className="consent-phone">문의 {sitePhone}</p>
      </div>
    );
  }

  return (
    <div className="consent-actions">
      {message && (
        <p className={`consent-msg${error ? " is-err" : ""}`}>{message}</p>
      )}
      <button
        type="button"
        className="consent-btn consent-btn-agree"
        disabled={saving}
        onClick={() => respond("agree")}
      >
        {saving ? "처리 중…" : "동의합니다"}
      </button>
      <button
        type="button"
        className="consent-btn consent-btn-decline"
        disabled={saving}
        onClick={() => respond("decline")}
      >
        거부합니다
      </button>
      <p className="consent-note">
        동의 후에도 문자 안내에 따라 수신을 거부할 수 있습니다.
      </p>
    </div>
  );
}
