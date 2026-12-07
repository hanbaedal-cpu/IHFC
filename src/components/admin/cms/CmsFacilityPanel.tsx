"use client";

import { useState } from "react";
import { GalleryPickerModal } from "@/components/admin/cms/GalleryPickerModal";

export type FacilityCard = {
  name: string;
  size: string;
  desc: string;
  image: string;
};

type Props = {
  items: FacilityCard[];
  index: number;
  onSelect: (index: number) => void;
  onChange: (index: number, patch: Partial<FacilityCard>) => void;
  onAdd: () => void;
  onRemove: (index: number) => void;
  onMove: (index: number, delta: -1 | 1) => void;
  onBack: () => void;
  onSave: () => void;
  saving?: boolean;
  message?: string;
  extraActions?: React.ReactNode;
};

export function CmsFacilityPanel({
  items,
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
  const [galleryOpen, setGalleryOpen] = useState(false);
  const item = items[index];

  return (
    <aside className="cms-slot-panel" aria-label="시설 카드 편집">
      <div className="cms-slot-panel-head">
        <h2>시설 카드 편집</h2>
        <code className="cms-slot-path">
          facilities.card[{index + 1}]
        </code>
      </div>

      {message && <div className="msg ok cms-slot-msg">{message}</div>}

      <button type="button" className="btn btn-ghost btn-sm" onClick={onBack}>
        ← 제목·본문 편집으로
      </button>

      <p className="cms-fac-order-lead">
        미리보기 그리드와 아래 목록에서 <strong>표시 순서</strong>를 바꿀 수
        있습니다. 순서는 저장 후 공개 시설안내 페이지에 그대로 반영됩니다.
      </p>

      <div className="cms-fac-order-list" aria-label="카드 표시 순서">
        <div className="cms-fac-order-list-title">카드 표시 순서</div>
        {items.map((it, i) => (
          <div
            key={`${it.name}-${i}`}
            className={`cms-fac-order-row${i === index ? " is-active" : ""}`}
          >
            <span className="cms-fac-order-num">{i + 1}</span>
            <button
              type="button"
              className="cms-fac-order-label"
              onClick={() => onSelect(i)}
            >
              {it.name || "(이름 없음)"}
            </button>
            <div className="cms-fac-order-actions">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={i === 0}
                aria-label={`${it.name || "카드"} 앞으로`}
                onClick={() => onMove(i, -1)}
              >
                ▲
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={i === items.length - 1}
                aria-label={`${it.name || "카드"} 뒤로`}
                onClick={() => onMove(i, 1)}
              >
                ▼
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="field cms-slot-picker">
        <label htmlFor="cms-fac-select">편집할 카드</label>
        <select
          id="cms-fac-select"
          value={index}
          onChange={(e) => onSelect(Number(e.target.value))}
        >
          {items.map((it, i) => (
            <option key={i} value={i}>
              {i + 1}. {it.name || "(이름 없음)"}
            </option>
          ))}
        </select>
      </div>

      {item && (
        <>
          <div className="cms-slot-block">
            {item.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={item.image}
                alt={item.name}
                style={{
                  width: "100%",
                  height: 120,
                  objectFit: "cover",
                  borderRadius: "0.5rem",
                  marginBottom: "0.5rem",
                }}
              />
            )}
            <button
              type="button"
              className="btn btn-primary cms-slot-img-btn"
              onClick={() => setGalleryOpen(true)}
            >
              갤러리에서 이미지 선택
            </button>
            <GalleryPickerModal
              open={galleryOpen}
              onClose={() => setGalleryOpen(false)}
              currentUrl={item.image}
              onPick={(url) => onChange(index, { image: url })}
            />
          </div>

          <div className="field">
            <label>구분 (면적·특징)</label>
            <input
              type="text"
              value={item.size}
              placeholder="예) 약 330㎡ (100평)"
              onChange={(e) => onChange(index, { size: e.target.value })}
            />
          </div>

          <div className="field">
            <label>이름</label>
            <input
              type="text"
              value={item.name}
              placeholder="예) 101호(특실)"
              onChange={(e) => onChange(index, { name: e.target.value })}
            />
          </div>

          <div className="field cms-slot-content">
            <label>설명</label>
            <textarea
              rows={4}
              value={item.desc}
              onChange={(e) => onChange(index, { desc: e.target.value })}
            />
            <p className="cms-slot-hint">
              한국어로만 입력하세요. 영어·중국어는 저장 시 자동 번역됩니다.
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
              disabled={index === items.length - 1}
              onClick={() => onMove(index, 1)}
            >
              ▼ 뒤로
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={items.length <= 1}
              onClick={() => {
                if (confirm(`'${item.name || "이 카드"}' 카드를 삭제할까요?`)) {
                  onRemove(index);
                }
              }}
            >
              카드 삭제
            </button>
          </div>
        </>
      )}

      <button type="button" className="btn btn-ghost" onClick={onAdd}>
        + 카드 추가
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
