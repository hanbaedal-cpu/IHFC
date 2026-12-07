import type { ReactNode } from "react";
import { SystemDocPdfActions } from "@/components/admin/system/SystemDocPdfActions";
import type { ManualTone } from "@/lib/system-manuals";

export function SystemDocLayout({
  title,
  lead,
  pdfHref,
  accent = "sage",
  children,
}: {
  title: string;
  lead?: string;
  pdfHref?: string;
  accent?: ManualTone;
  children: ReactNode;
}) {
  return (
    <article className={`system-doc system-doc--${accent}`}>
      <header className="system-doc-hero">
        <div className="system-doc-hero-copy">
          <p className="system-doc-kicker">시스템관리 매뉴얼</p>
          <h1>{title}</h1>
          {lead ? <p className="system-doc-lead">{lead}</p> : null}
          {pdfHref ? (
            <SystemDocPdfActions pdfHref={pdfHref} title={title} />
          ) : null}
        </div>
      </header>
      <div className="system-doc-stack">{children}</div>
    </article>
  );
}

export function SystemDocSection({
  heading,
  imageSrc,
  imageCaption,
  tone = "sage",
  children,
}: {
  heading: string;
  imageSrc: string;
  imageCaption?: string;
  tone?: ManualTone;
  children: ReactNode;
}) {
  return (
    <section className={`system-doc-block system-doc-block--${tone}`}>
      <div className="system-doc-block-visual">
        <div className="system-doc-device" aria-hidden>
          <span />
          <span />
          <span />
        </div>
        <figure>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={imageSrc} alt={imageCaption || heading} />
          {imageCaption ? <figcaption>{imageCaption}</figcaption> : null}
        </figure>
      </div>
      <div className="system-doc-block-copy">
        <h2>{heading}</h2>
        {children}
      </div>
    </section>
  );
}
