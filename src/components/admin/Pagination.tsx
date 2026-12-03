"use client";

type Props = {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  /** 한 블록에 보여줄 숫자 개수 (기본 10) */
  blockSize?: number;
};

/**
 * 하단 페이지 번호:  «  ‹ 이전블록 첫페이지  [현재 블록 숫자 10개]  다음블록 첫페이지 ›  »
 *  - 숫자 버튼은 10개 단위 블록으로 표시 (예: 11~20)
 *  - ‹ / › 는 이전/다음 블록의 첫 페이지로 이동하며 그 페이지 번호를 함께 표시
 *  - « / » 는 맨 처음 / 맨 뒤 페이지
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

  const prevTarget = blockStart > 1 ? blockStart - blockSize : null;
  const nextTarget = blockEnd < totalPages ? blockEnd + 1 : null;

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
          prevTarget
            ? `이전 블록 첫 페이지(${prevTarget})`
            : "이전 블록"
        }
        title={prevTarget ? `${prevTarget}페이지로` : "이전"}
        disabled={prevTarget === null}
        onClick={() => prevTarget && onChange(prevTarget)}
      >
        ‹{prevTarget ? <span className="admin-pager-target">{prevTarget}</span> : null}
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
        aria-label={
          nextTarget ? `다음 블록 첫 페이지(${nextTarget})` : "다음 블록"
        }
        title={nextTarget ? `${nextTarget}페이지로` : "다음"}
        disabled={nextTarget === null}
        onClick={() => nextTarget && onChange(nextTarget)}
      >
        {nextTarget ? <span className="admin-pager-target">{nextTarget}</span> : null}›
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
