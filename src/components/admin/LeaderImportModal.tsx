"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { formatPhone } from "@/lib/utils";

type Sample = {
  name: string;
  phone: string;
  company: string;
  reference: string;
  nameConflict: boolean;
};

type Summary = {
  dryRun: boolean;
  totalRows: number;
  people: number;
  newCount: number;
  existingCount: number;
  created: number;
  mergedRows: number;
  duplicateCount: number;
  nameConflictCount: number;
  nameMissingCount: number;
  invalidCount: number;
  invalid: { rowNo: number; nameCell: string; phone: string; reason: string }[];
  samples: Sample[];
};

type Props = {
  onClose: () => void;
  /** 등록이 끝났을 때(목록 새로고침 + 안내 메시지) */
  onDone: (message: string) => void;
};

export default function LeaderImportModal({ onClose, onDone }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && !busy) onClose();
    }
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [busy, onClose]);

  async function send(target: File, dryRun: boolean) {
    setBusy(true);
    setError("");
    try {
      const body = new FormData();
      body.append("file", target);
      body.append("dryRun", dryRun ? "1" : "0");
      const res = await fetch("/api/funeral-leaders/import", {
        method: "POST",
        body,
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(
          res.status === 401
            ? "로그인이 만료되었습니다. 다시 로그인해 주세요."
            : data?.error || "엑셀을 처리하지 못했습니다."
        );
        return null;
      }
      return data as Summary;
    } catch {
      setError("엑셀 처리 중 오류가 발생했습니다. 네트워크 상태를 확인해 주세요.");
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0] ?? null;
    e.target.value = "";
    setSummary(null);
    setError("");
    setFile(picked);
    if (!picked) return;
    const result = await send(picked, true);
    if (result) setSummary(result);
  }

  async function commit() {
    if (!file) return;
    const result = await send(file, false);
    if (!result) return;
    onDone(
      `엑셀 등록 완료: 신규 ${result.created}명 등록, 이미 등록된 번호 ${result.existingCount}명 건너뜀` +
        (result.duplicateCount
          ? `, 중복 번호 ${result.duplicateCount}명은 '중복'으로 표시했습니다.`
          : ".")
    );
  }

  return createPortal(
    <div
      className="admin-gallery-modal-backdrop"
      role="presentation"
      onClick={() => {
        if (!busy) onClose();
      }}
    >
      <div
        className="admin-gallery-modal"
        style={{ width: "min(44rem, 100%)" }}
        role="dialog"
        aria-modal="true"
        aria-label="엑셀 일괄 등록"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="admin-gallery-modal-title">
          <h2>엑셀로 일괄 등록</h2>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={busy}
            onClick={onClose}
          >
            닫기
          </button>
        </div>

        <p className="admin-gallery-lead" style={{ marginTop: 0 }}>
          .xlsx에서 「이름」「이동전화」「그룹명」 열을 읽어 <b>추가로 등록</b>
          합니다. 이름은 <b>회사,이름</b> 형식입니다.{" "}
          <b>이미 DB에 있는 연락처는 저장하지 않고 건너뜁니다.</b> 엑셀 안에서
          같은 번호가 여러 행이면 하나로 합치고, 이전 소속은 <b>참고</b>에
          남기며 <b>중복</b>으로 표시합니다.
        </p>

        <div className="field">
          <label>엑셀 파일 (.xlsx)</label>
          <input
            type="file"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            disabled={busy}
            onChange={onPick}
          />
        </div>

        {busy && (
          <div className="msg ok">
            {summary ? "등록하는 중입니다…" : "파일을 분석하는 중입니다…"}
          </div>
        )}
        {error && <div className="msg err">{error}</div>}

        {summary && !busy && (
          <>
            <div className="table-wrap">
              <table>
                <tbody>
                  <tr>
                    <th>엑셀 행 수</th>
                    <td>{summary.totalRows.toLocaleString()}행</td>
                  </tr>
                  <tr>
                    <th>사람 수 (번호 기준)</th>
                    <td>{summary.people.toLocaleString()}명</td>
                  </tr>
                  <tr>
                    <th>신규 등록 예정</th>
                    <td>
                      <b>{summary.newCount.toLocaleString()}명</b>
                    </td>
                  </tr>
                  <tr>
                    <th>이미 등록된 번호 (건너뜀)</th>
                    <td>{summary.existingCount.toLocaleString()}명</td>
                  </tr>
                  <tr>
                    <th>같은 번호라 합친 행</th>
                    <td>
                      {summary.mergedRows.toLocaleString()}행 (중복 표시{" "}
                      {summary.duplicateCount}명)
                    </td>
                  </tr>
                  <tr>
                    <th>이름이 서로 다른 중복</th>
                    <td>{summary.nameConflictCount}명 (등록 후 확인)</td>
                  </tr>
                  <tr>
                    <th>이름이 비어 있음 (ㅇㅇㅇ 등)</th>
                    <td>{summary.nameMissingCount}명 (등록 후 확인)</td>
                  </tr>
                  <tr>
                    <th>형식 오류로 제외</th>
                    <td>{summary.invalidCount}행</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {summary.samples.length > 0 && (
              <>
                <h3 style={{ marginBottom: "0.4rem" }}>중복 처리 예시</h3>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>이름</th>
                        <th>연락처</th>
                        <th>상조회사(최신)</th>
                        <th>참고(이전)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {summary.samples.map((s) => (
                        <tr key={s.phone}>
                          <td>
                            {s.name}
                            {s.nameConflict && " ⚠"}
                          </td>
                          <td>{formatPhone(s.phone)}</td>
                          <td>{s.company || "-"}</td>
                          <td style={{ whiteSpace: "normal" }}>{s.reference}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {summary.invalid.length > 0 && (
              <div className="msg err">
                제외된 행:{" "}
                {summary.invalid
                  .map((r) => `${r.rowNo}행(${r.nameCell || "-"})`)
                  .join(", ")}
              </div>
            )}

            <div className="inline-actions" style={{ marginTop: "1rem" }}>
              <button
                type="button"
                className="btn btn-primary"
                disabled={busy || summary.newCount === 0}
                onClick={commit}
              >
                {summary.newCount === 0
                  ? "등록할 신규 번호 없음"
                  : `${summary.newCount.toLocaleString()}명 등록`}
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                disabled={busy}
                onClick={onClose}
              >
                취소
              </button>
            </div>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}
