"use client";

type Props = {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
};

/**
 * 하단 페이지 번호:  «  ‹  1 2 3 … N  ›  »
 *  - « / » : 맨 처음 / 맨 뒤
 *  - ‹ / ›  : 이전/다음 페이지 (한 페이지씩)
 *  - 숫자 : 1부터 차례대로 모두 표시 (10단위 블록이 아님)
 */
export default function Pagination({ page, totalPages, onChange }: Props) {
  if (totalPages <= 1) return null;

  const current = Math.min(Math.max(page, 1), totalPages);
  const numbers: number[] = [];
  for (let n = 1; n <= totalPages; n++) numbers.push(n);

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
        aria-label="이전 페이지"
        title="이전"
        disabled={current === 1}
        onClick={() => onChange(current - 1)}
      >
        ‹
      </button>
      {numbers.map((n) => (
        <button
          key={n}
          type="button"
          className={`admin-pager-btn${n === current ? " is-current" : ""}`}
          aria-current={n === current ? "page" : undefined}
          onClick={() => onChange(n)}
        >
          {n}
        </button>
      ))}
      <button
        type="button"
        className="admin-pager-btn admin-pager-icon"
        aria-label="다음 페이지"
        title="다음"
        disabled={current === totalPages}
        onClick={() => onChange(current + 1)}
      >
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
