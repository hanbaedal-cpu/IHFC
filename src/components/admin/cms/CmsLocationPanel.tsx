"use client";

import { useState } from "react";
import { GalleryPickerModal } from "@/components/admin/cms/GalleryPickerModal";
import { t } from "@/lib/i18n/dictionaries";
import { SETTINGS_DICTIONARY_FALLBACK } from "@/lib/i18n/locale-fields";

/** 오시는길 설정 필드 키 */
export const LOCATION_FIELD_IDS = [
  "locLabel",
  "locTitle",
  "locLead",
  "locAddressLabel",
  "locAddressLine1",
  "locAddressLine2",
  "locZip",
  "locHallPhone",
  "locHospitalPhone",
  "locCallLabel",
  "locCopyLabel",
  "locOpenMapLabel",
  "locNote",
  "locInquiry",
  "locConsultLabel",
  "locSubwayTitle",
  "locSubwayL1",
  "locSubwayL2",
  "locBusTitle",
  "locBusL1",
  "locBusL2",
  "locBusL3",
  "locCarTitle",
  "locCarL1",
  "locCarL2",
  "locParkingTitle",
  "locParkingL1",
  "locParkingL2",
] as const;

export type LocationFieldId = (typeof LOCATION_FIELD_IDS)[number];

/** 오시는길 설정 필드 정의 (라벨·힌트·여러 줄 여부) */
export const LOCATION_FIELD_DEFS: {
  id: LocationFieldId;
  label: string;
  multiline?: boolean;
  hint?: string;
}[] = [
  { id: "locLabel", label: "상단 라벨", hint: "예) LOCATION" },
  { id: "locTitle", label: "제목", hint: "예) 오시는 길" },
  { id: "locLead", label: "설명", multiline: true },
  { id: "locAddressLabel", label: "주소 라벨", hint: "예) 주소" },
  { id: "locAddressLine1", label: "주소 1줄" },
  { id: "locAddressLine2", label: "주소 2줄" },
  { id: "locZip", label: "우편번호 라벨", hint: "예) 우편번호" },
  { id: "locHallPhone", label: "전화 라벨 1", hint: "예) 장례식장" },
  { id: "locHospitalPhone", label: "전화 라벨 2", hint: "예) 병원 대표전화" },
  { id: "locCallLabel", label: "전화 연결 버튼", hint: "예) 전화 연결" },
  { id: "locCopyLabel", label: "주소 복사 버튼", hint: "예) 주소 복사" },
  { id: "locOpenMapLabel", label: "지도 열기 버튼", hint: "예) 지도에서 열기" },
  { id: "locNote", label: "하단 안내", multiline: true },
  { id: "locInquiry", label: "문의하기 링크", hint: "예) 문의하기" },
  { id: "locConsultLabel", label: "상담 안내 문구", hint: "예) 24시간 상담" },
  { id: "locSubwayTitle", label: "지하철 제목" },
  { id: "locSubwayL1", label: "지하철 안내 1" },
  { id: "locSubwayL2", label: "지하철 안내 2" },
  { id: "locBusTitle", label: "버스 제목" },
  { id: "locBusL1", label: "버스 안내 1" },
  { id: "locBusL2", label: "버스 안내 2" },
  { id: "locBusL3", label: "버스 안내 3" },
  { id: "locCarTitle", label: "자가용 제목" },
  { id: "locCarL1", label: "자가용 안내 1" },
  { id: "locCarL2", label: "자가용 안내 2" },
  { id: "locParkingTitle", label: "주차 제목" },
  { id: "locParkingL1", label: "주차 안내 1" },
  { id: "locParkingL2", label: "주차 안내 2" },
];

/** 비어 있는 필드는 사전의 현재 문구를 보여준다 (공개 페이지와 동일) */
export function displayLocValue(
  settings: Record<string, unknown>,
  field: string
): string {
  const raw = String(settings[field] ?? "").trim();
  if (raw) return raw;
  const dictKey = SETTINGS_DICTIONARY_FALLBACK[field as keyof typeof SETTINGS_DICTIONARY_FALLBACK];
  return dictKey ? t("ko", dictKey) : "";
}

type Props = {
  values: Record<string, unknown>;
  mapImageUrl: string;
  onChange: (field: string, value: string) => void;
  onMapImageChange: (url: string) => void;
  onBack: () => void;
  onSave: () => void;
  saving?: boolean;
  message?: string;
  extraActions?: React.ReactNode;
};

export function CmsLocationPanel({
  values,
  mapImageUrl,
  onChange,
  onMapImageChange,
  onBack,
  onSave,
  saving,
  message,
  extraActions,
}: Props) {
  const [galleryOpen, setGalleryOpen] = useState(false);
  return (
    <aside className="cms-slot-panel" aria-label="오시는길 편집">
      <div className="cms-slot-panel-head">
        <h2>오시는길 편집</h2>
        <code className="cms-slot-path">home.location</code>
      </div>

      {message && <div className="msg ok cms-slot-msg">{message}</div>}

      <button type="button" className="btn btn-ghost btn-sm" onClick={onBack}>
        ← 히어로 편집으로
      </button>

      <div className="cms-slot-block">
        {mapImageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={mapImageUrl}
            alt="오시는길 지도"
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
          지도 이미지 선택
        </button>
        <div className="field cms-slot-img-url">
          <label>지도 이미지 주소 직접 입력</label>
          <input
            type="url"
            value={mapImageUrl}
            placeholder="https://… 또는 /images/…"
            onChange={(e) => onMapImageChange(e.target.value)}
          />
        </div>
        <p className="cms-slot-hint">비어 있으면 기본 안내 지도가 표시됩니다.</p>
        <GalleryPickerModal
          open={galleryOpen}
          onClose={() => setGalleryOpen(false)}
          currentUrl={mapImageUrl}
          onPick={onMapImageChange}
        />
      </div>

      {LOCATION_FIELD_DEFS.map((def) => (
        <div key={def.id} className="field cms-slot-content">
          <label>{def.label}</label>
          {def.multiline ? (
            <textarea
              rows={3}
              value={displayLocValue(values, def.id)}
              onChange={(e) => onChange(def.id, e.target.value)}
            />
          ) : (
            <input
              type="text"
              value={displayLocValue(values, def.id)}
              placeholder={def.hint}
              onChange={(e) => onChange(def.id, e.target.value)}
            />
          )}
        </div>
      ))}

      <p className="cms-slot-hint">
        한국어로만 입력하세요. 영어·중국어는 저장 시 자동 번역됩니다.
      </p>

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
