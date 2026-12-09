"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { formatPhone } from "@/lib/utils";
import { formatKstDateTime } from "@/lib/time";
import {
  MMS_SUBJECT_MAX_BYTES,
  type SmsKind,
} from "@/lib/sms-bytes";
import {
  MMS_IMAGE_TARGET_BYTES,
  prepareMmsImageFile,
} from "@/lib/mms-image-compress-client";
import {
  AD_OPT_OUT_LINE,
  adPrefix,
  advertisingByteInfo,
  isAdQuietHours,
  normalizeAdBrand,
  type AdBrandInfo,
} from "@/lib/sms-ad";
import { SmsPhonePreview } from "@/components/admin/SmsPhonePreview";
import Pagination from "@/components/admin/Pagination";

const PAGE_SIZE = 10;

type Leader = {
  _id: string;
  name: string;
  phone: string;
  company?: string;
  active?: boolean;
  adConsent?: boolean | null;
  smsBlocked?: boolean;
};

function receiveLabel(l: Leader) {
  if (l.smsBlocked) return "수신차단";
  if (l.adConsent === true) return "동의";
  if (l.adConsent === false) return "거부";
  return "미확인";
}

function canSendTo(l: Leader) {
  return l.active !== false && l.adConsent === true && !l.smsBlocked;
}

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
  const [kind, setKind] = useState<SmsKind>("MMS");
  const [text, setText] = useState("");
  const [subject, setSubject] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const [logs, setLogs] = useState<Log[]>([]);
  const [page, setPage] = useState(1);
  const [selectedNo, setSelectedNo] = useState(1);
  const [brand, setBrand] = useState<AdBrandInfo>(() => normalizeAdBrand(null));
  const [quietHours, setQuietHours] = useState(false);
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
    (async () => {
      try {
        const res = await fetch("/api/settings", { cache: "no-store" });
        const data = await res.json();
        if (res.ok) {
          setBrand(
            normalizeAdBrand({
              siteName: data?.settings?.siteName,
              phone: data?.settings?.phone,
            })
          );
        }
      } catch {
        /* 기본 상호·전화 사용 */
      }
    })();
    loadLogs();
  }, []);

  useEffect(() => {
    const tick = () => setQuietHours(isAdQuietHours());
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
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
    () => leaders.filter(canSendTo),
    [leaders]
  );
  const activeIds = useMemo(() => activeLeaders.map((l) => l._id), [activeLeaders]);

  const totalPages = Math.max(1, Math.ceil(leaders.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const firstRowNo = (safePage - 1) * PAGE_SIZE + 1;
  const pageItems = leaders.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );
  const selectedRow =
    selectedNo >= firstRowNo && selectedNo < firstRowNo + pageItems.length
      ? selectedNo
      : firstRowNo;

  function goPage(next: number) {
    setPage(next);
    setSelectedNo((next - 1) * PAGE_SIZE + 1);
  }

  const adInfo = useMemo(
    () =>
      advertisingByteInfo({
        kind,
        text,
        subject,
        brand,
      }),
    [kind, text, subject, brand]
  );
  const overLimit = adInfo.textOver;
  const subjectOver = adInfo.subjectOver;
  const canCompose =
    text.trim().length > 0 && !overLimit && !subjectOver && !quietHours;

  function toggle(id: string) {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function pickImage(file: File | undefined) {
    if (fileRef.current) fileRef.current.value = "";
    if (!file) return;

    const originalKb = Math.ceil(file.size / 1024);
    try {
      const result = await prepareMmsImageFile(file);
      const outKb = Math.ceil(result.file.size / 1024);
      setImage(result.file);

      const parts: string[] = [];
      if (result.converted) parts.push("JPG로 변환");
      if (result.compressed || result.file.size !== file.size) {
        parts.push(`${originalKb}KB → ${outKb}KB`);
      }
      if (parts.length) {
        notify(
          `이미지를 ${parts.join(" · ")} 처리해 첨부했습니다. (솔라피 JPG · 한도 200KB, 목표 ${Math.floor(MMS_IMAGE_TARGET_BYTES / 1024)}KB)`
        );
      } else {
        notify("");
      }
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "이미지 처리에 실패했습니다.",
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
    if (quietHours) {
      notify(
        "광고성 문자는 오후 9시~다음날 오전 8시(수신 시각 기준)에 발송할 수 없습니다.",
        true
      );
      return;
    }
    if (!canCompose) {
      notify(
        overLimit
          ? `광고 표기·푸터 포함 본문이 ${adInfo.maxText}바이트를 넘었습니다. (현재 ${adInfo.textBytes}바이트) MMS(장문)를 이용해 주세요.`
          : subjectOver
            ? `광고 표기 포함 제목이 ${MMS_SUBJECT_MAX_BYTES}바이트를 넘었습니다.`
            : "메시지 내용을 입력해 주세요.",
        true
      );
      return;
    }
    if (
      !confirm(
        `${kind === "SMS" ? "SMS" : "LMS/MMS"} 광고 문자를 ${target === "all" ? "전체" : "선택한"} 상조팀장 ${count}명에게 발송할까요?\n\n최종 문구에 ${adPrefix(brand)} · 연락처 · ${AD_OPT_OUT_LINE}이 자동 포함됩니다.`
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
      <h1>SMS, MMS 발송</h1>
      <p style={{ color: "var(--muted)" }}>
        광고성 문자로 발송됩니다. 발송 시 {adPrefix(brand)} 접두와 연락처·
        {AD_OPT_OUT_LINE}이 자동 포함됩니다.{" "}
        <strong>광고 수신에 동의했고 수신차단이 아닌 대상만</strong> 발송됩니다.
        동의 요청은 「동의 요청 발송」, 현황·차단은 「문자 수신 현황」에서
        확인하세요. 솔라피 키가 없으면 모의 발송으로 기록됩니다.
      </p>

      <div className="panel">
        {quietHours ? (
          <div className="msg err" style={{ marginBottom: "0.85rem" }}>
            현재는 야간 시간대(21:00~08:00, 수신 시각 기준)라 광고 문자를 발송할 수
            없습니다.
          </div>
        ) : null}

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
            LMS/MMS (2,000바이트 · 이미지)
          </button>
        </div>
        <small style={{ color: "var(--muted)", display: "block", marginTop: "0.45rem" }}>
          광고 필수 문구 때문에 SMS(90바이트)는 거의 쓸 수 없습니다. 보통 LMS/MMS를
          사용하세요.
        </small>

        {kind === "MMS" && (
          <div className="field" style={{ marginTop: "0.8rem" }}>
            <label>
              제목 (앞에 (광고) 자동 · 최종 최대 {MMS_SUBJECT_MAX_BYTES}바이트)
            </label>
            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="제목 내용"
              style={subjectOver ? { borderColor: "#c0392b" } : undefined}
            />
            <small style={{ color: subjectOver ? "#c0392b" : "var(--muted)" }}>
              최종 제목 {adInfo.subjectBytes} / {MMS_SUBJECT_MAX_BYTES} 바이트
            </small>
          </div>
        )}

        <div className="field" style={{ marginTop: "0.8rem" }}>
          <label>
            메시지 내용 (앞에 {adPrefix(brand)}, 아래 연락처·수신거부 자동)
          </label>
          <textarea
            rows={kind === "SMS" ? 4 : 8}
            value={text}
            onChange={(e) => setText(e.target.value)}
            style={overLimit ? { borderColor: "#c0392b" } : undefined}
          />
          <small style={{ color: overLimit ? "#c0392b" : "var(--muted)" }}>
            최종 본문 {adInfo.textBytes} / {adInfo.maxText} 바이트
            {kind === "SMS"
              ? " (한글 45자 · 영어 90자 한도, 광고 문구 포함)"
              : " (한글 1,000자 · 영어 2,000자 한도, 광고 문구 포함)"}
            {overLimit && " — 글자 수를 줄이거나 LMS/MMS로 전환하세요."}
          </small>
        </div>

        {kind === "MMS" && (
          <div className="field">
            <label>
              이미지 첨부 (선택 · PNG/WebP 등도 JPG로 자동 변환 · 200KB 초과 시 압축)
            </label>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,image/bmp,.jpg,.jpeg,.png,.webp,.gif,.bmp"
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
                {image.name} · {Math.ceil(image.size / 1024)}KB (JPG)
              </small>
            ) : (
              <small style={{ color: "var(--muted)" }}>
                이미지를 첨부하지 않으면 텍스트만 장문(LMS)으로 발송됩니다.
              </small>
            )}
          </div>
        )}

        {message && <div className={`msg ${error ? "err" : "ok"}`}>{message}</div>}

        <div className="inline-actions">
          <button
            className="btn btn-ghost"
            type="button"
            onClick={() => setPreviewOpen(true)}
          >
            미리보기
          </button>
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
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        kind={kind}
        subject={adInfo.subject}
        text={adInfo.text}
        imageUrl={kind === "MMS" ? preview : ""}
        overLimit={overLimit}
        subjectOver={subjectOver}
        bytes={adInfo.textBytes}
        maxBytes={adInfo.maxText}
      />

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
          선택 {selected.length}명 / 발송 가능 {activeIds.length}명 (동의·미차단)
        </span>
      </div>

      <div className="panel" style={{ marginBottom: "1rem" }}>
        <div className="table-wrap">
          <table className="leader-table">
            <thead>
              <tr>
                <th>번호</th>
                <th>선택</th>
                <th>이름</th>
                <th>연락처</th>
                <th>소속</th>
                <th>명단 사용</th>
                <th>수신 동의</th>
              </tr>
            </thead>
            <tbody>
              {leaders.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    등록된 상조팀장이 없습니다. 업무관리 → 상조팀장 등록에서 먼저
                    등록해 주세요.
                  </td>
                </tr>
              ) : (
                pageItems.map((item, idx) => {
                  const rowNo = firstRowNo + idx;
                  const inactive = item.active === false;
                  const disabled = !canSendTo(item);
                  return (
                    <tr
                      key={item._id}
                      style={disabled ? { opacity: 0.55 } : undefined}
                      className={
                        rowNo === selectedRow ? "leader-row-selected" : undefined
                      }
                      onClick={() => setSelectedNo(rowNo)}
                    >
                      <td>{rowNo}</td>
                      <td>
                        <input
                          type="checkbox"
                          disabled={disabled}
                          checked={selected.includes(item._id)}
                          onChange={() => toggle(item._id)}
                          onClick={(e) => e.stopPropagation()}
                          aria-label={`${item.name} 선택`}
                        />
                      </td>
                      <td>{item.name}</td>
                      <td>{formatPhone(item.phone)}</td>
                      <td>{item.company || "-"}</td>
                      <td>{inactive ? "사용 안 함" : "사용"}</td>
                      <td>{receiveLabel(item)}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          page={safePage}
          totalItems={leaders.length}
          pageSize={PAGE_SIZE}
          selected={selectedRow}
          onPageChange={goPage}
          onSelect={(rowNo) => {
            setSelectedNo(rowNo);
            const nextPage = Math.max(1, Math.ceil(rowNo / PAGE_SIZE));
            setPage(nextPage);
          }}
        />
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
                <th>발송 결과</th>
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
