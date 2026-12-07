import type { ReactNode } from "react";

export function SystemDocLayout({
  title,
  lead,
  imageSrc,
  imageAlt,
  children,
}: {
  title: string;
  lead?: string;
  imageSrc: string;
  imageAlt: string;
  children: ReactNode;
}) {
  return (
    <article className="system-doc">
      <header className="system-doc-head">
        <h1>{title}</h1>
        {lead ? <p className="system-doc-lead">{lead}</p> : null}
      </header>
      <div className="system-doc-layout">
        <figure className="system-doc-visual">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={imageSrc} alt={imageAlt} />
        </figure>
        <div className="system-doc-body">{children}</div>
      </div>
    </article>
  );
}