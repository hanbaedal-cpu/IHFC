import type { Metadata } from "next";
import { Noto_Sans_KR, Noto_Serif_KR, Noto_Serif_SC } from "next/font/google";
import { VisitTracker } from "@/components/home/VisitTracker";
import { getLocale } from "@/lib/i18n/locale";
import "./globals.css";
import "@/styles/public.css";

const bodyFont = Noto_Sans_KR({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["300", "400", "500", "700", "900"],
});

const displayFont = Noto_Serif_KR({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

/** 중국어(간체): 제목·본문·강조 모두 명조(Noto Serif SC)
 * Next 16 타입은 SC에 latin 계열 subset만 허용한다( chinese-simplified 불가).
 * CJK 글리프는 latin subset 로드 시에도 Google Fonts unicode-range 로 포함된다. */
const zhFont = Noto_Serif_SC({
  variable: "--font-zh-serif",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://ichfuneral.com";

const siteTitle = "근로복지공단 인천병원 장례식장";
const siteDescription =
  "근로복지공단 인천병원 장례식장. 24시간 상담·고인 이송, 투명한 요금과 품격 있는 장례 서비스를 제공합니다.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${siteTitle} | 인천 부평 장례식장`,
    template: `%s | ${siteTitle}`,
  },
  description: siteDescription,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "ko_KR",
    url: "/",
    siteName: siteTitle,
    title: siteTitle,
    description: siteDescription,
    images: [
      {
        url: "/images/og-share.png",
        width: 1200,
        height: 630,
        type: "image/png",
        alt: siteTitle,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: siteDescription,
    images: ["/images/og-share.png"],
  },
  icons: {
    icon: [{ url: "/favicon.png", type: "image/png" }],
    apple: [{ url: "/images/link-preview.png", type: "image/png" }],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  const htmlLang = locale === "zh" ? "zh-CN" : locale === "en" ? "en" : "ko";

  return (
    <html
      lang={htmlLang}
      data-locale={locale}
      className={`${bodyFont.variable} ${displayFont.variable} ${zhFont.variable} h-full`}
    >
      <body className="min-h-full antialiased">
        <VisitTracker />
        {children}
      </body>
    </html>
  );
}
