"use client";

import { useEffect, useState } from "react";

type Form = {
  facebookUrl: string;
  instagramUrl: string;
  youtubeUrl: string;
  naverBlogUrl: string;
};

export default function AdminSnsPage() {
  const [form, setForm] = useState<Form>({
    facebookUrl: "",
    instagramUrl: "",
    youtubeUrl: "",
    naverBlogUrl: "",
  });
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((data) =>
        setForm({
          facebookUrl: data.settings?.facebookUrl || "",
          instagramUrl: data.settings?.instagramUrl || "",
          youtubeUrl: data.settings?.youtubeUrl || "",
          naverBlogUrl: data.settings?.naverBlogUrl || "",
        })
      );
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const normalized: Form = { ...form };
    for (const key of Object.keys(normalized) as (keyof Form)[]) {
      const v = normalized[key].trim();
      if (!v) {
        normalized[key] = "";
        continue;
      }
      if (!/^https?:\/\//i.test(v)) {
        setError(true);
        setMessage("SNS URL은 http:// 또는 https:// 로 시작해야 합니다.");
        return;
      }
      normalized[key] = v;
    }
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(normalized),
    });
    if (res.ok) {
      setForm(normalized);
      setError(false);
      setMessage("SNS URL이 저장되었습니다.");
    } else {
      setError(true);
      setMessage("저장에 실패했습니다.");
    }
  }

  return (
    <div>
      <h1>SNS 관리</h1>
      <p style={{ color: "var(--muted)" }}>
        우측 고정 SNS 아이콘에 연결할 URL을 등록합니다. (Create/Update)
      </p>
      <form className="panel" onSubmit={save}>
        {message && <div className={`msg ${error ? "err" : "ok"}`}>{message}</div>}
        {(
          [
            ["facebookUrl", "Facebook URL"],
            ["instagramUrl", "Instagram URL"],
            ["youtubeUrl", "YouTube URL"],
            ["naverBlogUrl", "네이버 블로그 URL"],
          ] as const
        ).map(([key, label]) => (
          <div className="field" key={key}>
            <label>{label}</label>
            <input
              value={form[key]}
              onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
              placeholder="https://"
            />
          </div>
        ))}
        <button className="btn btn-primary" type="submit">
          저장
        </button>
      </form>
    </div>
  );
}
