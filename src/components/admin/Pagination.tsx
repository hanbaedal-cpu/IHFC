"use client";

type Props = {
  /** 현재 페이지 (1부터) */
  page: number;
  /** 전체 행 수 (예: 892) */
  totalItems: number;
  /** 페이지당 행 수 (기본 10) */
  pageSize?: number;
  onChange: (page: number) => void;
};

/**
 * 하단 리스트 번호:  «  ‹ 이전페이지 첫 번호  [현재 페이지의 행 번호 10개]  다음페이지 첫 번호 ›  »
 *  - 숫자는 페이지 번호가 아니라 리스트 일련번호(1 ~ 전체 건수)로 표시합니다.
 *  - 현재 페이지에 보이는 행들의 번호를 보여주고, 숫자를 누르면 그 번호가 속한 페이지로 이동합니다.
 *  - « / » 는 맨 처음 / 맨 뒤 페이지로 이동합니다.
 */
export default function Pagination({
  page,
  totalItems,
  pageSize = 10,
  onChange,
}: Props) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalPages <= 1) return null;

  const current = Math.min(Math.max(page, 1), totalPages);
  const firstRow = (current - 1) * pageSize + 1;
  const lastRow = Math.min(current * pageSize, totalItems);
  const numbers: number[] = [];
  for (let n = firstRow; n <= lastRow; n++) numbers.push(n);

  const prevFirstRow = current > 1 ? firstRow - pageSize : null;
  const nextFirstRow = current < totalPages ? lastRow + 1 : null;

  const goToRow = (row: number) => onChange(Math.ceil(row / pageSize));

  return (
    <nav className="admin-pager" aria-label="페이지 이동">
      <button
        type="button"
        className="admin-pager-btn admin-pager-icon"
        aria-label="맨 처음 페이지"
        title="처음"
        disabled={current === 1}
        onClick={() => onChange(1)}
      >
        «
      </button>
      <button
        type="button"
        className="admin-pager-btn admin-pager-icon"
        aria-label={
          prevFirstRow
            ? `이전 페이지(${prevFirstRow}번 행부터)`
            : "이전 페이지"
        }
        title={prevFirstRow ? `이전 페이지(${prevFirstRow}번)` : "이전"}
        disabled={prevFirstRow === null}
        onClick={() => prevFirstRow !== null && onChange(current - 1)}
      >
        ‹
        {prevFirstRow ? (
          <span className="admin-pager-target">{prevFirstRow}</span>
        ) : null}
      </button>
      {numbers.map((n) => (
        <button
          key={n}
          type="button"
          className={`admin-pager-btn${n === firstRow ? " is-current" : ""}`}
          aria-current={n === firstRow ? "page" : undefined}
          title={`${n}번 행이 있는 페이지로`}
          onClick={() => goToRow(n)}
        >
          {n}
        </button>
      ))}
      <button
        type="button"
        className="admin-pager-btn admin-pager-icon"
        aria-label={
          nextFirstRow
            ? `다음 페이지(${nextFirstRow}번 행부터)`
            : "다음 페이지"
        }
        title={nextFirstRow ? `다음 페이지(${nextFirstRow}번)` : "다음"}
        disabled={nextFirstRow === null}
        onClick={() => nextFirstRow !== null && onChange(current + 1)}
      >
        {nextFirstRow ? (
          <span className="admin-pager-target">{nextFirstRow}</span>
        ) : null}
        ›
      </button>
      <button
        type="button"
        className="admin-pager-btn admin-pager-icon"
        aria-label="맨 뒤 페이지"
        title="맨뒤"
        disabled={current === totalPages}
        onClick={() => onChange(totalPages)}
      >
        »
      </button>
    </nav>
  );
}
