"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { formatPhone } from "@/lib/utils";
import { formatKstDateTime } from "@/lib/time";
import {
  MMS_SUBJECT_MAX_BYTES,
  isJpegBytes,
  maxBytesFor,
  messageByteLength,
  type SmsKind,
} from "@/lib/sms-bytes";
import {
  MMS_IMAGE_TARGET_BYTES,
  compressMmsJpegFile,
} from "@/lib/mms-image-compress-client";
import { SmsPhonePreview } from "@/components/admin/SmsPhonePreview";

type Leader = {
  _id: string;
  name: string;
  phone: string;
  company?: string;
  active?: boolean;
};

type Log = {
  _id: string;
  createdAt: string;
  kind?: SmsKind;
  hasImage?: boolean;
  successCount: number;
  recipients?: string[];
  status: string;
  text: string;
};

const STATUS_LABEL: Record<string, string> = {
  sent: "발송",
  failed: "실패",
  mocked: "모의",
};

export default function LeaderListPage() {
  const [leaders, setLeaders] = useState<Leader[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [kind, setKind] = useState<SmsKind>("SMS");
  const [text, setText] = useState("");
  const [subject, setSubject] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const [logs, setLogs] = useState<Log[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  function notify(msg: string, isError = false) {
    setMessage(msg);
    setError(isError);
  }

  async function loadLogs() {
    try {
      const res = await fetch("/api/sms", { cache: "no-store" });
      const data = await res.json();
      if (res.ok) setLogs(data.items || []);
    } catch {
      /* 기록 조회 실패는 무시 */
    }
  }

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/funeral-leaders", { cache: "no-store" });
        const data = await res.json();
        if (!res.ok) {
          notify(data?.error || "상조팀장 목록을 불러오지 못했습니다.", true);
          return;
        }
        setLeaders(data.items || []);
      } catch {
        notify("상조팀장 목록을 불러오지 못했습니다.", true);
      }
    })();
    loadLogs();
  }, []);

  useEffect(() => {
    if (!image) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(image);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);

  const activeLeaders = useMemo(
    () => leaders.filter((l) => l.active !== false),
    [leaders]
  );
  const activeIds = useMemo(() => activeLeaders.map((l) => l._id), [activeLeaders]);

  const bytes = messageByteLength(text);
  const maxBytes = maxBytesFor(kind);
  const overLimit = bytes > maxBytes;
  const subjectBytes = messageByteLength(subject);
  const subjectOver = kind === "MMS" && subjectBytes > MMS_SUBJECT_MAX_BYTES;
  const canCompose = text.trim().length > 0 && !overLimit && !subjectOver;

  function toggle(id: string) {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function pickImage(file: File | undefined) {
    if (fileRef.current) fileRef.current.value = "";
    if (!file) return;
    const head = new Uint8Array(await file.slice(0, 3).arrayBuffer());
    if (!isJpegBytes(head)) {
      notify("MMS 이미지는 JPG 파일만 첨부할 수 있습니다.", true);
      return;
    }

    const originalKb = Math.ceil(file.size / 1024);
    try {
      const compressed = await compressMmsJpegFile(file);
      const outKb = Math.ceil(compressed.size / 1024);
      setImage(compressed);
      if (compressed !== file) {
        notify(
          `이미지를 ${originalKb}KB → ${outKb}KB로 압축해 첨부했습니다. (한도 200KB, 목표 ${Math.floor(MMS_IMAGE_TARGET_BYTES / 1024)}KB)`
        );
      } else {
        notify("");
      }
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "이미지 압축에 실패했습니다.",
        true
      );
    }
  }

  async function send(target: "selected" | "all") {
    const count = target === "all" ? activeIds.length : selected.length;
    if (!count) {
      notify(
        target === "all"
          ? "발송할 상조팀장이 없습니다."
          : "발송할 상조팀장을 선택해 주세요.",
        true
      );
      return;
    }
    if (!canCompose) {
      notify(
        overLimit
          ? `내용이 ${maxBytes}바이트를 넘었습니다.`
          : "메시지 내용을 입력해 주세요.",
        true
      );
      return;
    }
    if (
      !confirm(
        `${kind}를 ${target === "all" ? "전체" : "선택한"} 상조팀장 ${count}명에게 발송할까요?`
      )
    ) {
      return;
    }

    setSending(true);
    notify("");
    try {
      const fd = new FormData();
      fd.append("kind", kind);
      fd.append("text", text);
      fd.append("subject", kind === "MMS" ? subject : "");
      fd.append("target", target);
      fd.append("leaderIds", JSON.stringify(selected));
      if (kind === "MMS" && image) fd.append("image", image);

      const res = await fetch("/api/sms", { method: "POST", body: fd });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        notify(
          res.status === 401
            ? "로그인이 만료되었습니다. 다시 로그인해 주세요."
            : data?.error || "발송에 실패했습니다.",
          true
        );
        return;
      }
      const r = data.result;
      notify(
        `${r.mockMode ? "[모의발송] " : ""}${r.successCount}/${r.total}건 처리 · ${r.providerMessage}`
      );
      await loadLogs();
    } catch {
      notify("발송 중 오류가 발생했습니다. 네트워크 상태를 확인해 주세요.", true);
    } finally {
      setSending(false);
    }
  }

  return (
    <div>
      <h1>상조팀장 리스트</h1>
      <p style={{ color: "var(--muted)" }}>
        상조팀장을 선택해 SMS·MMS를 발송합니다. 솔라피 키가 없으면 모의 발송으로
        기록됩니다.
      </p>

      <div className="panel sms-compose-panel">
        <div className="sms-compose">
          <div className="sms-compose-form">
            <div className="inline-actions" role="group" aria-label="발송 방식">
              <button
                type="button"
                className={`btn ${kind === "SMS" ? "btn-primary" : "btn-ghost"}`}
                aria-pressed={kind === "SMS"}
                onClick={() => {
                  setKind("SMS");
                  setImage(null);
                  setSubject("");
                }}
              >
                SMS (90바이트)
              </button>
              <button
                type="button"
                className={`btn ${kind === "MMS" ? "btn-primary" : "btn-ghost"}`}
                aria-pressed={kind === "MMS"}
                onClick={() => setKind("MMS")}
              >
                MMS (2,000바이트 · 이미지)
              </button>
            </div>

            {kind === "MMS" && (
              <div className="field" style={{ marginTop: "0.8rem" }}>
                <label>제목 (선택, 최대 {MMS_SUBJECT_MAX_BYTES}바이트)</label>
                <input
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  style={subjectOver ? { borderColor: "#c0392b" } : undefined}
                />
                <small style={{ color: subjectOver ? "#c0392b" : "var(--muted)" }}>
                  {subjectBytes} / {MMS_SUBJECT_MAX_BYTES} 바이트
                </small>
              </div>
            )}

            <div className="field" style={{ marginTop: "0.8rem" }}>
              <label>메시지 내용</label>
              <textarea
                rows={kind === "SMS" ? 4 : 8}
                value={text}
                onChange={(e) => setText(e.target.value)}
                style={overLimit ? { borderColor: "#c0392b" } : undefined}
              />
              <small style={{ color: overLimit ? "#c0392b" : "var(--muted)" }}>
                {bytes} / {maxBytes} 바이트
                {kind === "SMS"
                  ? " (한글 45자 · 영어 90자)"
                  : " (한글 1,000자 · 영어 2,000자)"}
                {overLimit && " — 글자 수를 줄여 주세요."}
              </small>
            </div>

            {kind === "MMS" && (
              <div className="field">
                <label>이미지 첨부 (JPG · 선택 · 200KB 초과 시 자동 압축)</label>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg"
                  hidden
                  onChange={(e) => pickImage(e.target.files?.[0])}
                />
                <div className="inline-actions">
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => fileRef.current?.click()}
                  >
                    이미지 선택
                  </button>
                  {image && (
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => setImage(null)}
                    >
                      이미지 제거
                    </button>
                  )}
                </div>
                {image ? (
                  <small style={{ color: "var(--muted)" }}>
                    {image.name} · {Math.ceil(image.size / 1024)}KB · 우측 미리보기에
                    반영됩니다
                  </small>
                ) : (
                  <small style={{ color: "var(--muted)" }}>
                    이미지를 첨부하지 않으면 텍스트만 장문(LMS)으로 발송됩니다.
                  </small>
                )}
              </div>
            )}

            {message && (
              <div className={`msg ${error ? "err" : "ok"}`}>{message}</div>
            )}

            <div className="inline-actions">
              <button
                className="btn btn-primary"
                type="button"
                disabled={sending || !selected.length || !canCompose}
                onClick={() => send("selected")}
              >
                {sending ? "발송 중…" : `선택 발송 (${selected.length}명)`}
              </button>
              <button
                className="btn btn-ghost"
                type="button"
                disabled={sending || !activeIds.length || !canCompose}
                onClick={() => send("all")}
              >
                전체 발송 ({activeIds.length}명)
              </button>
            </div>
          </div>

          <SmsPhonePreview
            kind={kind}
            subject={subject}
            text={text}
            imageUrl={kind === "MMS" ? preview : ""}
            overLimit={overLimit}
            subjectOver={subjectOver}
            bytes={bytes}
            maxBytes={maxBytes}
          />
        </div>
      </div>

      <div className="inline-actions" style={{ margin: "0.6rem 0" }}>
        <button
          className="btn btn-ghost"
          type="button"
          onClick={() => setSelected(activeIds)}
        >
          전체 선택
        </button>
        <button className="btn btn-ghost" type="button" onClick={() => setSelected([])}>
          선택 해제
        </button>
        <span style={{ color: "var(--muted)", alignSelf: "center" }}>
          선택 {selected.length}명 / 사용 중 {activeIds.length}명
        </span>
      </div>

      <div className="table-wrap" style={{ marginBottom: "1rem" }}>
        <table>
          <thead>
            <tr>
              <th>선택</th>
              <th>이름</th>
              <th>연락처</th>
              <th>소속</th>
              <th>상태</th>
            </tr>
          </thead>
          <tbody>
            {leaders.length === 0 ? (
              <tr>
                <td colSpan={5}>
                  등록된 상조팀장이 없습니다. 업무관리 → 상조팀장 등록에서 먼저
                  등록해 주세요.
                </td>
              </tr>
            ) : (
              leaders.map((item) => {
                const inactive = item.active === false;
                return (
                  <tr key={item._id} style={inactive ? { opacity: 0.5 } : undefined}>
                    <td>
                      <input
                        type="checkbox"
                        disabled={inactive}
                        checked={selected.includes(item._id)}
                        onChange={() => toggle(item._id)}
                        aria-label={`${item.name} 선택`}
                      />
                    </td>
                    <td>{item.name}</td>
                    <td>{formatPhone(item.phone)}</td>
                    <td>{item.company || "-"}</td>
                    <td>{inactive ? "사용 안 함" : "사용"}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="panel">
        <h3 style={{ marginTop: 0 }}>발송 기록</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>일시</th>
                <th>구분</th>
                <th>건수</th>
                <th>상태</th>
                <th>내용</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log._id}>
                  <td>{formatKstDateTime(log.createdAt)}</td>
                  <td>
                    {log.kind || "SMS"}
                    {log.hasImage ? " (이미지)" : ""}
                  </td>
                  <td>
                    {log.successCount}/{log.recipients?.length ?? 0}
                  </td>
                  <td>{STATUS_LABEL[log.status] || log.status}</td>
                  <td style={{ whiteSpace: "normal", maxWidth: 360 }}>{log.text}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
