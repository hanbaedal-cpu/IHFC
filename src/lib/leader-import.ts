/**
 * 상조팀장 엑셀 일괄 등록 — 행 분석/병합 로직 (순수 함수)
 *
 * 엑셀 형식 예: 이름 | 그룹명 | (빈 열) | 이동전화
 *   - 이름: "회사,이름" (예: "C&G,양경찬", "더피플/더리본/대명,이승훈")
 *   - 그룹명: "/1. 상조('26.8,9월)" — 등록 시점
 *
 * 같은 전화번호가 여러 행이면 한 명으로 합치고,
 * 가장 최근(그룹명 날짜) 행을 상조회사/이름으로, 이전 행은 참고에 남깁니다.
 */

export type RawRow = {
  /** 엑셀 행 번호(머리글 포함, 1부터) */
  rowNo: number;
  nameCell: string;
  group: string;
  phone: string;
};

export type MergedLeader = {
  name: string;
  phone: string;
  company: string;
  memo: string;
  /** 이전 행(다른 회사/이름) 요약 */
  reference: string;
  /** 같은 번호가 엑셀에 2행 이상 있었던 경우 */
  duplicate: boolean;
  /** 같은 번호에 서로 다른 이름이 있는 경우 */
  nameConflict: boolean;
  nameMissing: boolean;
  rowNos: number[];
};

export type InvalidRow = {
  rowNo: number;
  nameCell: string;
  phone: string;
  reason: string;
};

export type ImportAnalysis = {
  totalRows: number;
  leaders: MergedLeader[];
  invalid: InvalidRow[];
  /** 같은 번호라 다른 행에 합쳐진 행 수 */
  mergedRows: number;
};

const PLACEHOLDER = /^[ㅇ0oO○\s.-]*$/;

/** 'ㅇㅇㅇ', '00' 처럼 이름/회사 자리를 채워 둔 표기인지 */
export function isPlaceholderName(value: string) {
  return PLACEHOLDER.test(value.replace(/\s+/g, " ").trim());
}

function clean(value: string) {
  const v = value.replace(/\s+/g, " ").trim();
  return PLACEHOLDER.test(v) ? "" : v;
}

/** "회사,이름" → { company, name } (구분자가 쉼표가 아닌 일부 행도 처리) */
export function splitNameCell(cell: string) {
  const s = cell.replace(/，/g, ",").trim();
  const comma = s.indexOf(",");
  let companyRaw = "";
  let nameRaw = s;
  if (comma >= 0) {
    companyRaw = s.slice(0, comma);
    nameRaw = s.slice(comma + 1);
  } else {
    const m = s.match(/^(.+)[./]([^./]+)$/);
    if (m) {
      companyRaw = m[1];
      nameRaw = m[2];
    }
  }
  return {
    company: clean(companyRaw),
    name: clean(nameRaw),
    /** 'ㅇㅇㅇ' 처럼 이름 자리에 적힌 원본 표기 */
    rawName: nameRaw.trim(),
  };
}

/** 그룹명에서 날짜 순서값 + 표시용 라벨 추출: "…('26.8,9월)" → 2609, "26.8,9월" */
export function parseGroup(group: string) {
  const m = group.match(/(\d{2})\s*\.\s*([\d,\s]+)\s*월/);
  if (!m) return { order: 0, label: "" };
  const months = m[2]
    .split(",")
    .map((x) => parseInt(x.trim(), 10))
    .filter((n) => Number.isFinite(n));
  const month = months.length ? Math.max(...months) : 0;
  return {
    order: parseInt(m[1], 10) * 100 + month,
    label: `${m[1]}.${m[2].replace(/\s/g, "")}월`,
  };
}

/** 엑셀 셀 값(숫자로 저장된 번호 포함) → 숫자만 남긴 연락처 */
export function cleanPhone(raw: unknown) {
  let digits = String(raw ?? "").replace(/\D/g, "");
  // 숫자 셀로 저장돼 맨 앞 0이 사라진 경우 (1012345678)
  if (digits.length === 10 && digits.startsWith("10")) digits = `0${digits}`;
  return digits;
}

type Entry = {
  rowNo: number;
  company: string;
  name: string;
  rawName: string;
  order: number;
  label: string;
  group: string;
};

export function analyzeRows(rows: RawRow[]): ImportAnalysis {
  const invalid: InvalidRow[] = [];
  const byPhone = new Map<string, Entry[]>();

  for (const row of rows) {
    const phone = cleanPhone(row.phone);
    if (phone.length < 10 || phone.length > 11) {
      invalid.push({
        rowNo: row.rowNo,
        nameCell: row.nameCell,
        phone: row.phone,
        reason: "연락처 형식이 올바르지 않습니다.",
      });
      continue;
    }
    const { company, name, rawName } = splitNameCell(row.nameCell);
    const { order, label } = parseGroup(row.group);
    const list = byPhone.get(phone) ?? [];
    list.push({
      rowNo: row.rowNo,
      company,
      name,
      rawName,
      order,
      label,
      group: row.group,
    });
    byPhone.set(phone, list);
  }

  const leaders: MergedLeader[] = [];
  let mergedRows = 0;

  for (const [phone, entries] of byPhone) {
    // 오래된 것 → 최신 순 (같은 시점이면 파일에서 아래쪽 행이 최신)
    const sorted = [...entries].sort(
      (a, b) => a.order - b.order || a.rowNo - b.rowNo
    );
    const latest = sorted[sorted.length - 1];
    mergedRows += sorted.length - 1;

    // 최신 행에 값이 비어(ㅇㅇㅇ 등) 있으면 그 이전 행의 값을 사용
    const company =
      [...sorted].reverse().find((e) => e.company)?.company ?? "";
    const name = [...sorted].reverse().find((e) => e.name)?.name ?? "";
    const nameMissing = !name;
    // 이름이 없으면 원본 표기('ㅇㅇㅇ')를 그대로 두고 확인 대상으로 표시
    const fallbackName =
      [...sorted].reverse().find((e) => e.rawName)?.rawName || "이름 미상";

    const distinctNames = new Set(sorted.map((e) => e.name).filter(Boolean));
    const nameConflict = distinctNames.size > 1;

    // 참고: 선택된 (회사, 이름)과 다른 이전 행만, 중복 제거해 오래된 순으로
    const seen = new Set<string>([`${company}|${name}`]);
    const refs: string[] = [];
    for (const e of sorted) {
      const key = `${e.company}|${e.name}`;
      if (seen.has(key)) continue;
      if (!e.company && !e.name) continue;
      // 이름 자리가 비어 있었을 뿐 회사/이름이 같은 행은 참고할 내용이 없음
      if (e.company === company && (!e.name || e.name === name)) continue;
      seen.add(key);
      const who =
        e.name && e.name !== name
          ? `${e.company ? `${e.company}·` : ""}${e.name}`
          : e.company;
      if (!who) continue; // 회사/이름 정보가 없는 행(ㅇㅇ 등)은 남길 내용이 없음
      refs.push(`${who}${e.label ? `(${e.label})` : ""}`);
    }

    const reference = refs.length ? `이전: ${refs.join(", ")}` : "";

    leaders.push({
      name: name || fallbackName,
      phone,
      company,
      memo: latest.label ? `엑셀 등록(${latest.label})` : "엑셀 등록",
      reference,
      // 같은 번호가 2행 이상이면 중복 표시 (참고 내용이 없어도 표시)
      duplicate: sorted.length > 1,
      nameConflict,
      nameMissing,
      rowNos: sorted.map((e) => e.rowNo),
    });
  }

  return { totalRows: rows.length, leaders, invalid, mergedRows };
}

/** 2차원 시트 데이터 → RawRow[] (머리글로 열 위치를 찾음) */
export function sheetToRawRows(data: unknown[][]): {
  rows: RawRow[];
  error?: string;
} {
  if (!data.length) return { rows: [], error: "엑셀에 데이터가 없습니다." };
  const header = (data[0] ?? []).map((c) => String(c ?? "").trim());
  const find = (...keys: string[]) =>
    header.findIndex((h) => keys.some((k) => h.includes(k)));
  const nameIdx = find("이름", "성명");
  const phoneIdx = find("이동전화", "휴대", "연락처", "전화");
  const groupIdx = find("그룹");
  if (nameIdx < 0 || phoneIdx < 0) {
    return {
      rows: [],
      error:
        "첫 행에서 '이름'과 '이동전화(연락처)' 열을 찾지 못했습니다. 머리글을 확인해 주세요.",
    };
  }
  const rows: RawRow[] = [];
  for (let i = 1; i < data.length; i++) {
    const r = data[i] ?? [];
    const nameCell = String(r[nameIdx] ?? "").trim();
    const phone = String(r[phoneIdx] ?? "").trim();
    const group = groupIdx >= 0 ? String(r[groupIdx] ?? "").trim() : "";
    if (!nameCell && !phone) continue; // 빈 행
    rows.push({ rowNo: i + 1, nameCell, group, phone });
  }
  return { rows };
}
