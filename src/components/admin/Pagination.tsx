"use client";

type Props = {
  /** 현재 페이지 (1부터) */
  page: number;
  /** 전체 행 수 (예: 892) */
  totalItems: number;
  /** 페이지당 행 수 (기본 10) */
  pageSize?: number;
  /** 선택된 리스트 번호 (1 ~ totalItems) */
  selected: number;
  /** « ‹ › » 로 페이지가 바뀔 때 */
  onPageChange: (page: number) => void;
  /** 숫자(리스트 번호)를 눌러 선택할 때 */
  onSelect: (rowNo: number) => void;
};

/**
 * 하단 리스트 번호:  «  ‹ 이전 첫 번호  [현재 페이지의 번호 10개]  다음 첫 번호 ›  »
 *  - 숫자는 페이지 번호가 아니라 리스트 일련번호(1 ~ 전체 건수)입니다.
 *  - 숫자를 누르면 그 번호가 선택(남색)되고, 표에서 같은 번호의 행이 표시됩니다.
 *  - ‹ / › 는 이전/다음 10개 묶음으로, « / » 는 맨 처음 / 맨 뒤로 이동합니다.
 */
export default function Pagination({
  page,
  totalItems,
  pageSize = 10,
  selected,
  onPageChange,
  onSelect,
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

  return (
    <nav className="admin-pager" aria-label="리스트 번호 이동">
      <button
        type="button"
        className="admin-pager-btn admin-pager-icon"
        aria-label="맨 처음"
        title="처음"
        disabled={current === 1}
        onClick={() => onPageChange(1)}
      >
        «
      </button>
      <button
        type="button"
        className="admin-pager-btn admin-pager-icon"
        aria-label={
          prevFirstRow ? `이전 ${pageSize}개(${prevFirstRow}번부터)` : "이전"
        }
        title={prevFirstRow ? `${prevFirstRow}번부터` : "이전"}
        disabled={prevFirstRow === null}
        onClick={() => onPageChange(current - 1)}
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
          className={`admin-pager-btn${n === selected ? " is-current" : ""}`}
          aria-current={n === selected ? "true" : undefined}
          onClick={() => onSelect(n)}
        >
          {n}
        </button>
      ))}
      <button
        type="button"
        className="admin-pager-btn admin-pager-icon"
        aria-label={
          nextFirstRow ? `다음 ${pageSize}개(${nextFirstRow}번부터)` : "다음"
        }
        title={nextFirstRow ? `${nextFirstRow}번부터` : "다음"}
        disabled={nextFirstRow === null}
        onClick={() => onPageChange(current + 1)}
      >
        {nextFirstRow ? (
          <span className="admin-pager-target">{nextFirstRow}</span>
        ) : null}
        ›
      </button>
      <button
        type="button"
        className="admin-pager-btn admin-pager-icon"
        aria-label="맨 뒤"
        title="맨뒤"
        disabled={current === totalPages}
        onClick={() => onPageChange(totalPages)}
      >
        »
      </button>
    </nav>
  );
}
