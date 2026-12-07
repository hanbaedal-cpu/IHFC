"use client";

type Props = {
  pdfHref: string;
  title: string;
};

export function SystemDocPdfActions({ pdfHref, title }: Props) {
  return (
    <div className="system-doc-pdf-actions">
      <a
        className="btn btn-primary btn-sm"
        href={pdfHref}
        target="_blank"
        rel="noopener noreferrer"
      >
        PDF 바로보기
      </a>
      <a
        className="btn btn-ghost btn-sm"
        href={pdfHref}
        download={`${title}.pdf`}
      >
        PDF 다운로드
      </a>
    </div>
  );
}
