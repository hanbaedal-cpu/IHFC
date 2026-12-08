"use client";

import { useEffect, useMemo, useState } from "react";
import { formatPhone } from "@/lib/utils";
import { formatKstDateTime } from "@/lib/time";
import { isAdQuietHours } from "@/lib/sms-ad";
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

type KakaoKind = "CTA" | "ATA";

type Log = {
  _id: string;
  createdAt: string;
  kind?: KakaoKind;
  successCount: number;
  recipients?: string[];
  status: string;
  text: string;
  providerMessage?: string;
};

type Channel = { channelId: string; searchId: string; phoneNumber?: string };
type Template = {
  templateId: string;
  name: string;
  status?: string;
  content?: string;
};

const STATUS_LABEL: Record<string, string> = {
  sent: "발송",
  failed: "실패",
  mocked: "모의",
};

export default function KakaoSendPage() {
  const [leaders, setLeaders] = useState<Leader[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [kind, setKind] = useState<KakaoKind>("CTA");
  const [text, setText] = useState("");
  const [pfId, setPfId] = useState("");
  const [templateId, setTemplateId] = useState("");
  const [variablesJson, setVariablesJson] = useState("{}");
  const [adFlag, setAdFlag] = useState(true);
  const [disableSms, setDisableSms] = useState(false);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [metaNote, setMetaNote] = useState("");
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const [logs, setLogs] = useState<Log[]>([]);
  const [page, setPage] = useState(1);
  const [selectedNo, setSelectedNo] = useState(1);
  const [quietHours, setQuietHours] = useState(false);

  function notify(msg: string, isError = false) {
    setMessage(msg);
    setError(isError);
  }

  async function loadMetaAndLogs() {
    try {
      const res = await fetch("/api/kakao", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        notify(data?.error || "카카오 정보를 불러오지 못했습니다.", true);
        return;
      }
      setLogs(data.items || []);
      setChannels(data.meta?.channels || []);
      setTemplates(data.meta?.templates || []);
      if (!pfId && data.meta?.defaultPfId) setPfId(data.meta.defaultPfId);
      if (data.meta?.channelsError) setMetaNote(data.meta.channelsError);
      else if (data.meta?.mockMode) {
        setMetaNote("솔라피 키가 없어 모의 모드입니다.");
      } else {
        setMetaNote("");
      }
    } catch {
      notify("카카오 정보를 불러오지 못했습니다.", true);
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
    loadMetaAndLogs();
  }, []);

  useEffect(() => {
    const tick = () => setQuietHours(isAdQuietHours());
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, []);

  const activeLeaders = useMemo(
    () => leaders.filter((l) => l.active !== false),
    [leaders]
  );
  const eligible = useMemo(() => {
    if (kind === "CTA" && adFlag) {
      return activeLeaders.filter(
        (l) => l.adConsent === true && !l.smsBlocked
      );
    }
    return activeLeaders.filter((l) => !l.smsBlocked);
  }, [activeLeaders, kind, adFlag]);

  const totalPages = Math.max(1, Math.ceil(eligible.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const firstRowNo = (safePage - 1) * PAGE_SIZE + 1;
  const pageItems = eligible.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );
  const selectedRow =
    selectedNo >= firstRowNo && selectedNo < firstRowNo + pageItems.length
      ? selectedNo
      : firstRowNo;

  const pageIds = pageItems.map((i) => i._id);
  const allPageSelected =
    pageIds.length > 0 && pageIds.every((id) => selected.includes(id));

  function toggleOne(id: string) {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function togglePage() {
    if (allPageSelected) {
      setSelected((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelected((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  }

  async function send(target: "selected" | "all") {
    if (target === "selected" && !selected.length) {
      notify("발송할 대상을 선택해 주세요.", true);
      return;
    }
    if (kind === "CTA" && !text.trim()) {
      notify("친구톡 내용을 입력해 주세요.", true);
      return;
    }
    if (kind === "ATA" && !templateId.trim()) {
      notify("알림톡 템플릿 ID를 입력해 주세요.", true);
      return;
    }
    if (!pfId.trim()) {
      notify("카카오 채널(pfId)을 선택하거나 입력해 주세요.", true);
      return;
    }

    let variables: Record<string, string> = {};
    if (kind === "ATA") {
      try {
        const parsed = JSON.parse(variablesJson || "{}");
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          variables = Object.fromEntries(
            Object.entries(parsed).map(([k, v]) => [k, String(v ?? "")])
          );
        } else {
          notify("변수 JSON 형식이 올바르지 않습니다.", true);
          return;
        }
      } catch {
        notify("변수 JSON을 확인해 주세요. 예: {\"#{이름}\":\"홍길동\"}", true);
        return;
      }
    }

    const count = target === "all" ? eligible.length : selected.length;
    const label = kind === "CTA" ? "친구톡" : "알림톡";
    if (
      !confirm(
        `${label}을 ${target === "all" ? "발송 가능" : "선택한"} ${count}명에게 발송할까요?\n채널 추가(친구)된 번호만 실제 수신됩니다.`
      )
    ) {
      return;
    }

    setSending(true);
    notify("");
    try {
      const res = await fetch("/api/kakao", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind,
          text: kind === "CTA" ? text : undefined,
          templateId: kind === "ATA" ? templateId : undefined,
          pfId,
          variables: kind === "ATA" ? variables : undefined,
          adFlag: kind === "CTA" ? adFlag : false,
          disableSms,
          target,
          leaderIds: selected,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        notify(data?.error || "발송에 실패했습니다.", true);
        return;
      }
      const r = data.result;
      notify(
        `${r.mockMode ? "[모의발송] " : ""}${r.successCount}/${r.total}건 처리 · ${r.providerMessage}`
      );
      await loadMetaAndLogs();
    } catch {
      notify("발송 중 오류가 발생했습니다.", true);
    } finally {
      setSending(false);
    }
  }

  return (
    <div>
      <h1>카카오톡 보내기</h1>
      <p style={{ color: "var(--muted)" }}>
        솔라피로 카카오 <strong>친구톡</strong> 또는 <strong>알림톡</strong>을
        보냅니다. 친구톡은 채널을 추가한 수신자만 받으며, 광고 친구톡은 수신
        동의한 대상만 발송됩니다. 사전 준비: 솔라피 카카오 채널 연동 +
        `SOLAPI_KAKAO_PF_ID`(또는 아래 채널 선택).
      </p>

      {message && (
        <div className={error ? "msg err" : "msg ok"}>{message}</div>
      )}
      {metaNote && <div className="msg err">{metaNote}</div>}

      <div className="panel">
        {kind === "CTA" && adFlag && quietHours ? (
          <div className="msg err" style={{ marginBottom: "0.85rem" }}>
            현재는 야간 시간대(21:00~08:00)라 광고 친구톡을 발송할 수 없습니다.
          </div>
        ) : null}

        <div className="inline-actions" role="group" aria-label="발송 유형">
          <button
            type="button"
            className={`btn ${kind === "CTA" ? "btn-primary" : "btn-ghost"}`}
            onClick={() => setKind("CTA")}
          >
            친구톡
          </button>
          <button
            type="button"
            className={`btn ${kind === "ATA" ? "btn-primary" : "btn-ghost"}`}
            onClick={() => setKind("ATA")}
          >
            알림톡
          </button>
        </div>

        <div className="field" style={{ marginTop: "0.85rem" }}>
          <label>카카오 채널 (pfId / channelId)</label>
          {channels.length > 0 ? (
            <select
              value={pfId}
              onChange={(e) => setPfId(e.target.value)}
            >
              <option value="">선택</option>
              {channels.map((c) => (
                <option key={c.channelId} value={c.channelId}>
                  {c.searchId || c.channelId} ({c.channelId})
                </option>
              ))}
            </select>
          ) : (
            <input
              value={pfId}
              onChange={(e) => setPfId(e.target.value)}
              placeholder="솔라피 카카오 채널 channelId"
            />
          )}
        </div>

        {kind === "CTA" ? (
          <>
            <div className="field">
              <label>친구톡 내용 (최대 1,000자)</label>
              <textarea
                rows={8}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="카카오톡으로 보낼 내용을 입력하세요."
              />
              <small style={{ color: "var(--muted)" }}>
                {text.length} / 1000자
              </small>
            </div>
            <label style={{ display: "flex", gap: "0.45rem", alignItems: "center" }}>
              <input
                type="checkbox"
                checked={adFlag}
                onChange={(e) => setAdFlag(e.target.checked)}
              />
              광고성 친구톡 (adFlag) — 동의·야간 제한 적용
            </label>
          </>
        ) : (
          <>
            <div className="field">
              <label>알림톡 템플릿</label>
              {templates.length > 0 ? (
                <select
                  value={templateId}
                  onChange={(e) => setTemplateId(e.target.value)}
                >
                  <option value="">선택</option>
                  {templates.map((t) => (
                    <option key={t.templateId} value={t.templateId}>
                      {t.name} ({t.templateId})
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  value={templateId}
                  onChange={(e) => setTemplateId(e.target.value)}
                  placeholder="승인된 템플릿 ID"
                />
              )}
            </div>
            <div className="field">
              <label>치환 변수 (JSON)</label>
              <textarea
                rows={4}
                value={variablesJson}
                onChange={(e) => setVariablesJson(e.target.value)}
                placeholder='{"#{이름}":"홍길동"}'
              />
            </div>
          </>
        )}

        <label
          style={{
            display: "flex",
            gap: "0.45rem",
            alignItems: "center",
            marginTop: "0.65rem",
          }}
        >
          <input
            type="checkbox"
            checked={disableSms}
            onChange={(e) => setDisableSms(e.target.checked)}
          />
          실패 시 문자 대체발송 사용 안 함
        </label>

        <div className="inline-actions" style={{ marginTop: "1rem" }}>
          <button
            type="button"
            className="btn btn-primary"
            disabled={
              sending ||
              (kind === "CTA" && adFlag && quietHours) ||
              !selected.length
            }
            onClick={() => send("selected")}
          >
            {sending ? "발송 중…" : `선택 대상 발송 (${selected.length})`}
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={
              sending ||
              (kind === "CTA" && adFlag && quietHours) ||
              !eligible.length
            }
            onClick={() => send("all")}
          >
            발송 가능 전체 ({eligible.length})
          </button>
        </div>
      </div>

      <h2 style={{ marginTop: "1.5rem" }}>발송 대상</h2>
      <p style={{ color: "var(--muted)", marginTop: "-0.35rem" }}>
        표시 기준:{" "}
        {kind === "CTA" && adFlag
          ? "사용 중 + 수신 동의 + 비차단"
          : "사용 중 + 비차단"}{" "}
        · 선택 {selected.length}명
      </p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th style={{ width: "2.5rem" }}>
                <input
                  type="checkbox"
                  checked={allPageSelected}
                  onChange={togglePage}
                  aria-label="현재 페이지 선택"
                />
              </th>
              <th>No</th>
              <th>이름</th>
              <th>연락처</th>
              <th>소속</th>
              <th>수신 동의</th>
            </tr>
          </thead>
          <tbody>
            {pageItems.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: "center", color: "#6b7280" }}>
                  발송 가능 대상이 없습니다.
                </td>
              </tr>
            ) : (
              pageItems.map((item, idx) => {
                const rowNo = firstRowNo + idx;
                return (
                  <tr
                    key={item._id}
                    className={rowNo === selectedRow ? "is-selected" : undefined}
                    onClick={() => setSelectedNo(rowNo)}
                  >
                    <td onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={selected.includes(item._id)}
                        onChange={() => toggleOne(item._id)}
                      />
                    </td>
                    <td>{rowNo}</td>
                    <td>{item.name}</td>
                    <td>{formatPhone(item.phone)}</td>
                    <td>{item.company || "-"}</td>
                    <td>{item.adConsent === true ? "동의" : "미동의"}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      <Pagination
        page={safePage}
        totalItems={eligible.length}
        pageSize={PAGE_SIZE}
        selected={selectedRow}
        onPageChange={(p) => {
          setPage(p);
          setSelectedNo((p - 1) * PAGE_SIZE + 1);
        }}
        onSelect={(n) => {
          setSelectedNo(n);
          setPage(Math.ceil(n / PAGE_SIZE));
        }}
      />

      <h2 style={{ marginTop: "1.5rem" }}>최근 발송</h2>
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
            {logs.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ textAlign: "center", color: "#6b7280" }}>
                  기록이 없습니다.
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log._id}>
                  <td>{formatKstDateTime(log.createdAt)}</td>
                  <td>{log.kind === "ATA" ? "알림톡" : "친구톡"}</td>
                  <td>
                    {log.successCount}/{(log.recipients || []).length}
                  </td>
                  <td>{STATUS_LABEL[log.status] || log.status}</td>
                  <td style={{ maxWidth: "28rem" }}>
                    <span title={log.text}>
                      {(log.text || "").slice(0, 80)}
                      {(log.text || "").length > 80 ? "…" : ""}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
