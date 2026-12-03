"use client";

export type GuideCard = {
  meta: string;
  title: string;
  items: string[];
};

type Props = {
  steps: GuideCard[];
  index: number;
  onSelect: (index: number) => void;
  onChange: (index: number, patch: Partial<GuideCard>) => void;
  onAdd: () => void;
  onRemove: (index: number) => void;
  onMove: (index: number, delta: -1 | 1) => void;
  onBack: () => void;
  onSave: () => void;
  saving?: boolean;
  message?: string;
  extraActions?: React.ReactNode;
};

export function CmsGuidePanel({
  steps,
  index,
  onSelect,
  onChange,
  onAdd,
  onRemove,
  onMove,
  onBack,
  onSave,
  saving,
  message,
  extraActions,
}: Props) {
  const step = steps[index];

  return (
    <aside className="cms-slot-panel" aria-label="이용안내 단계 편집">
      <div className="cms-slot-panel-head">
        <h2>이용안내 단계 편집</h2>
        <code className="cms-slot-path">guide.step[{index + 1}]</code>
      </div>

      {message && <div className="msg ok cms-slot-msg">{message}</div>}

      <button type="button" className="btn btn-ghost btn-sm" onClick={onBack}>
        ← 제목·본문 편집으로
      </button>

      <div className="field cms-slot-picker">
        <label htmlFor="cms-guide-select">편집할 단계</label>
        <select
          id="cms-guide-select"
          value={index}
          onChange={(e) => onSelect(Number(e.target.value))}
        >
          {steps.map((s, i) => (
            <option key={i} value={i}>
              {i + 1}. {s.title || "(제목 없음)"}
            </option>
          ))}
        </select>
      </div>

      {step && (
        <>
          <div className="field">
            <label>구분 (단계·일정)</label>
            <input
              type="text"
              value={step.meta}
              placeholder="예) 02 · 사망 당일 · 1일차"
              onChange={(e) => onChange(index, { meta: e.target.value })}
            />
          </div>

          <div className="field">
            <label>제목</label>
            <input
              type="text"
              value={step.title}
              placeholder="예) 임종 및 고인 안치"
              onChange={(e) => onChange(index, { title: e.target.value })}
            />
          </div>

          <div className="field cms-slot-content">
            <label>내용 (항목별로 입력)</label>
            {(step.items.length ? step.items : [""]).map((line, k) => (
              <div
                key={k}
                style={{ display: "flex", gap: "0.4rem", marginBottom: "0.4rem" }}
              >
                <input
                  type="text"
                  value={line}
                  placeholder={`내용 ${k + 1}`}
                  onChange={(e) => {
                    const next = step.items.length ? [...step.items] : [""];
                    next[k] = e.target.value;
                    onChange(index, { items: next });
                  }}
                  style={{ flex: 1 }}
                />
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={step.items.length <= 1}
                  onClick={() => {
                    onChange(index, {
                      items: step.items.filter((_, j) => j !== k),
                    });
                  }}
                >
                  삭제
                </button>
              </div>
            ))}
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onChange(index, { items: [...step.items, ""] })}
            >
              + 항목 추가
            </button>
            <p className="cms-slot-hint">
              내용 한 줄이 ● 항목 하나가 됩니다. 한국어로만 입력하세요.
              영어·중국어는 저장 시 자동 번역됩니다.
            </p>
          </div>

          <div className="cms-slot-extra">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={index === 0}
              onClick={() => onMove(index, -1)}
            >
              ▲ 앞으로
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={index === steps.length - 1}
              onClick={() => onMove(index, 1)}
            >
              ▼ 뒤로
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={steps.length <= 1}
              onClick={() => {
                if (confirm(`'${step.title || "이 단계"}' 단계를 삭제할까요?`)) {
                  onRemove(index);
                }
              }}
            >
              단계 삭제
            </button>
          </div>
        </>
      )}

      <button type="button" className="btn btn-ghost" onClick={onAdd}>
        + 단계 추가
      </button>

      {extraActions}

      <button
        type="button"
        className="btn btn-primary cms-slot-save"
        disabled={saving}
        onClick={onSave}
      >
        {saving ? "저장 중… (번역 포함, 잠시 걸릴 수 있어요)" : "저장"}
      </button>
    </aside>
  );
}
