"use client";

import Link from "next/link";
import type { SitemapLink } from "@/lib/sitemap";

export function SitemapVisualLinks({
  links,
  openPublic,
  onNavigate,
}: {
  links: SitemapLink[];
  openPublic?: boolean;
  onNavigate?: () => void;
}) {
  return (
    <div className="sitemap-visual-grid">
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className="sitemap-visual-card"
          target={openPublic ? "_blank" : undefined}
          scroll={link.href.startsWith("/admin") ? false : undefined}
          onClick={() => onNavigate?.()}
        >
          <span className="sitemap-visual-thumb">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={link.image || "/images/header-logo.png"} alt="" />
          </span>
          <span className="sitemap-visual-meta">
            <strong>{link.label}</strong>
            <em>바로가기 →</em>
          </span>
        </Link>
      ))}
    </div>
  );
}
