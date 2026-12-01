import Link from "next/link";
import { connectDB } from "@/lib/mongodb";
import { Consultation } from "@/models/Consultation";
import { Room } from "@/models/Room";
import { Memorial } from "@/models/Memorial";
import { Popup } from "@/models/Popup";
import { ensureAdminSeed } from "@/lib/auth";
import { NAV_ITEMS } from "@/lib/site-content";

export const dynamic = "force-dynamic";

const CARDS = [
  {
    key: "homepage",
    title: "홈페이지",
    desc: "공개 사이트 메뉴로 바로 이동합니다.",
    accent: "home",
    links: [
      { href: "/", label: "메인 홈" },
      ...NAV_ITEMS.map((item) => ({ href: item.href, label: item.label })),
      { href: "/sitemap", label: "사이트맵" },
    ],
  },
  {
    key: "site",
    title: "홈페이지관리",
    desc: "문구·이미지·팝업·SNS 등 사이트 콘텐츠를 관리합니다.",
    accent: "site",
    links: [
      { href: "/admin/pages", label: "메뉴 페이지 편집" },
      { href: "/admin/settings", label: "메인/히어로 설정" },
      { href: "/admin/gallery", label: "갤러리" },
      { href: "/admin/sns", label: "SNS 관리" },
      { href: "/admin/popups", label: "팝업관리" },
    ],
  },
  {
    key: "work",
    title: "업무관리",
    desc: "상담·빈소·추모글·문자 등 운영 업무를 처리합니다.",
    accent: "work",
    links: [
      { href: "/admin/consultations", label: "상담 신청 리스트" },
      { href: "/admin/consultations/status", label: "상담 현황" },
      { href: "/admin/sms", label: "문자 발송/답변" },
      { href: "/admin/rooms", label: "상주/빈소 등록" },
      { href: "/admin/rooms/list", label: "상주 리스트" },
      { href: "/admin/memorials", label: "추모글" },
      { href: "/admin/thankyou", label: "답례글" },
      { href: "/admin/supervisor", label: "슈퍼바이저 통계" },
    ],
  },
] as const;

export default async function AdminDashboardPage() {
  await ensureAdminSeed();
  await connectDB();
  const [newConsultations, rooms, memorials, popups] = await Promise.all([
    Consultation.countDocuments({ status: "new" }),
    Room.countDocuments({ status: { $in: ["preparing", "active"] } }),
    Memorial.countDocuments(),
    Popup.countDocuments({ active: true }),
  ]);

  return (
    <div className="admin-sitemap-page">
      <div className="admin-sitemap-head">
        <div>
          <p className="admin-sitemap-eyebrow">ADMIN SITEMAP</p>
          <h1>관리 사이트맵</h1>
          <p className="admin-sitemap-lead">
            홈페이지 · 홈페이지관리 · 업무관리를 카드에서 바로 선택하세요.
          </p>
        </div>
        <div className="admin-sitemap-stats">
          <span>신규 상담 <strong>{newConsultations}</strong></span>
          <span>운영 빈소 <strong>{rooms}</strong></span>
          <span>추모글 <strong>{memorials}</strong></span>
          <span>활성 팝업 <strong>{popups}</strong></span>
        </div>
      </div>

      <div className="admin-sitemap-cards">
        {CARDS.map((card) => (
          <article
            key={card.key}
            className={`admin-sitemap-card admin-sitemap-card-${card.accent}`}
          >
            <header>
              <h2>{card.title}</h2>
              <p>{card.desc}</p>
            </header>
            <ul>
              {card.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} target={card.key === "homepage" ? "_blank" : undefined}>
                    <span>{link.label}</span>
                    <span aria-hidden>→</span>
                  </Link>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </div>
  );
}
