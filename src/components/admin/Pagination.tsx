"use client";

type Props = {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  /** 숫자를 한 번에 보여줄 개수 (기본 10) */
  blockSize?: number;
};

/**
 * 하단 페이지 번호: « 처음 · ‹ 이전 10 · 1 2 … 10 · 다음 10 › · 맨뒤 »
 * 숫자는 10개 단위(1~10, 11~20 …)로 묶어서 보여줍니다.
 */
export default function Pagination({
  page,
  totalPages,
  onChange,
  blockSize = 10,
}: Props) {
  if (totalPages <= 1) return null;

  const current = Math.min(Math.max(page, 1), totalPages);
  const blockStart = Math.floor((current - 1) / blockSize) * blockSize + 1;
  const blockEnd = Math.min(blockStart + blockSize - 1, totalPages);
  const numbers: number[] = [];
  for (let n = blockStart; n <= blockEnd; n++) numbers.push(n);

  const hasPrevBlock = blockStart > 1;
  const hasNextBlock = blockEnd < totalPages;

  return (
    <nav className="admin-pager" aria-label="페이지 이동">
      <button
        type="button"
        className="admin-pager-btn"
        disabled={current === 1}
        onClick={() => onChange(1)}
      >
        « 처음
      </button>
      <button
        type="button"
        className="admin-pager-btn"
        disabled={!hasPrevBlock}
        title={`이전 ${blockSize}페이지`}
        onClick={() => onChange(blockStart - 1)}
      >
        ‹ 이전{blockSize}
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
        className="admin-pager-btn"
        disabled={!hasNextBlock}
        title={`다음 ${blockSize}페이지`}
        onClick={() => onChange(blockEnd + 1)}
      >
        다음{blockSize} ›
      </button>
      <button
        type="button"
        className="admin-pager-btn"
        disabled={current === totalPages}
        onClick={() => onChange(totalPages)}
      >
        맨뒤 »
      </button>
    </nav>
  );
}
