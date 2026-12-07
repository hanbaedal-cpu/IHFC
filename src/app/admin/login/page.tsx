"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

function LoginForm() {
  const searchParams = useSearchParams();
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "로그인 실패");
      const role = data.role as string | undefined;
      const defaultNext =
        role === "basic"
          ? "/admin/system"
          : role === "supervisor" || role === "ceo"
            ? "/admin/cms?slug=home"
            : "/admin/cms?slug=home";
      const next = searchParams.get("next") || defaultNext;
      // 모바일 Safari 등에서 클라이언트 라우팅만으로는 세션 쿠키가 반영되지 않는 경우 방지
      window.location.assign(next);
      return;
    } catch (err) {
      setError(err instanceof Error ? err.message : "로그인 실패");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="login-card" onSubmit={onSubmit}>
      <h1 style={{ marginTop: 0, fontFamily: "var(--font-display), serif" }}>관리자 로그인</h1>
      <p style={{ color: "var(--muted)" }}>홈페이지 관리 메뉴에 접근합니다.</p>
      {error && <div className="msg err">{error}</div>}
      <div className="field">
        <label>아이디</label>
        <input value={username} onChange={(e) => setUsername(e.target.value)} required />
      </div>
      <div className="field">
        <label>비밀번호</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
      </div>
      <button className="btn btn-primary" style={{ width: "100%" }} disabled={loading}>
        {loading ? "확인 중..." : "로그인"}
      </button>
    </form>
  );
}

export default function AdminLoginPage() {
  return (
    <div className="login-page" style={{ gridColumn: "1 / -1" }}>
      <Suspense>
        <LoginForm />
      </Suspense>
    </div>
  );
}
