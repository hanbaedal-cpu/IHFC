"use client";

import { useRef, useState } from "react";
import { compressGalleryImageFile } from "@/lib/gallery-image-compress-client";
import { GALLERY_UPLOAD_MAX_BYTES } from "@/lib/gallery-upload-limit";

type Props = {
  imageUrl: string;
  onUploaded: (url: string, fileName: string) => void;
  disabled?: boolean;
};

export function GalleryImageUpload({
  imageUrl,
  onUploaded,
  disabled,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busyLabel, setBusyLabel] = useState("");
  const [error, setError] = useState("");
  const uploading = busyLabel.length > 0;

  async function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError("");
    try {
      let prepared = file;
      if (file.size > GALLERY_UPLOAD_MAX_BYTES) {
        setBusyLabel("용량 조정 중…");
        prepared = await compressGalleryImageFile(file);
      }
      setBusyLabel("업로드 중…");
      const body = new FormData();
      body.append("file", prepared);
      const res = await fetch("/api/gallery/upload", {
        method: "POST",
        body,
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.url) {
        setError(
          res.status === 401
            ? "로그인이 만료되었습니다. 다시 로그인해 주세요."
            : data?.error || "업로드에 실패했습니다."
        );
        return;
      }
      onUploaded(data.url as string, data.fileName as string);
    } catch {
      setError("업로드 중 오류가 발생했습니다.");
    } finally {
      setBusyLabel("");
    }
  }

  return (
    <div className="gallery-upload">
      <label className="gallery-upload-label">이미지 파일</label>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="gallery-upload-input"
        disabled={disabled || uploading}
        onChange={onFileChange}
      />
      <div className="gallery-upload-row">
        <button
          type="button"
          className="btn btn-primary"
          disabled={disabled || uploading}
          onClick={() => inputRef.current?.click()}
        >
          {busyLabel || "파일 선택 · 업로드"}
        </button>
      </div>
      <p className="gallery-upload-hint">
        JPEG · PNG · WebP · GIF · 저장 시 최대 5MB (초과 시 브라우저에서 먼저 축소) · MongoDB
      </p>
      {error && <p className="msg err gallery-upload-err">{error}</p>}
      {imageUrl ? (
        <div className="gallery-upload-preview">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={imageUrl} alt="업로드 미리보기" />
          <code>{imageUrl}</code>
        </div>
      ) : null}
    </div>
  );
}