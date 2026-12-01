import Link from "next/link";
import { connectDB } from "@/lib/mongodb";
import { Consultation } from "@/models/Consultation";
import { Room } from "@/models/Room";
import { Popup } from "@/models/Popup";
import { ensureAdminSeed } from "@/lib/auth";
import { SITEMAP_CARDS } from "@/lib/sitemap";
import { SitemapVisualLinks } from "@/components/admin/SitemapVisualLinks";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  await ensureAdminSeed();
  await connectDB();
  const [newConsultations, rooms, popups] = await Promise.all([
    Consultation.countDocuments({ status: "new" }),
    Room.countDocuments({ status: { $in: ["preparing", "active"] } }),
    Popup.countDocuments({ active: true }),
  ]);

  return (
    <div className="admin-sitemap-page admin-sitemap-page-wide">
      <div className="admin-sitemap-head">
        <div>
          <p className="admin-sitemap-eyebrow">ADMIN SITEMAP</p>
          <h1>관리 사이트맵</h1>
          <p className="admin-sitemap-lead">
            홈페이지관리는 홈페이지와 같은 이미지·화면으로 메인 홈과 5개 서브메뉴를
            관리합니다.
          </p>
        </div>
        <div className="admin-sitemap-stats">
          <span>
            신규 상담 <strong>{newConsultations}</strong>
          </span>
          <span>
            운영 빈소 <strong>{rooms}</strong>
          </span>
          <span>
            활성 팝업 <strong>{popups}</strong>
          </span>
        </div>
      </div>

      <div className="admin-sitemap-cards">
        {SITEMAP_CARDS.map((card) => (
          <article
            key={card.key}
            className={`admin-sitemap-card admin-sitemap-card-${card.accent}${
              card.visual ? " admin-sitemap-card-visual" : ""
            }`}
          >
            <header>
              <h2>{card.title}</h2>
              <p>{card.desc}</p>
            </header>
            {card.visual ? (
              <SitemapVisualLinks
                links={card.links}
                openPublic={card.key === "homepage"}
              />
            ) : (
              <ul>
                {card.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href}>
                      <span>{link.label}</span>
                      <span aria-hidden>→</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
