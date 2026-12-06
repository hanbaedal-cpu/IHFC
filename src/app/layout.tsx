import type { Metadata } from "next";
import {
  Black_Han_Sans,
  Do_Hyeon,
  Gowun_Batang,
  Gugi,
  Jua,
  Nanum_Gothic,
  Nanum_Myeongjo,
  Noto_Sans_KR,
  Noto_Serif_KR,
  Noto_Serif_SC,
  Song_Myung,
} from "next/font/google";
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

/** CMS 폰트 모달용 웹폰트 (레거시 HY/휴먼 폰트의 Google Fonts 대응 폰트) */
const nanumGothicFont = Nanum_Gothic({
  variable: "--font-nanum-gothic",
  subsets: ["latin"],
  weight: ["400", "700", "800"],
});

const gugiFont = Gugi({
  variable: "--font-gugi",
  subsets: ["latin"],
  weight: ["400"],
});

const blackHanFont = Black_Han_Sans({
  variable: "--font-black-han",
  subsets: ["latin"],
  weight: ["400"],
});

const doHyeonFont = Do_Hyeon({
  variable: "--font-do-hyeon",
  subsets: ["latin"],
  weight: ["400"],
});

const juaFont = Jua({
  variable: "--font-jua",
  subsets: ["latin"],
  weight: ["400"],
});

const gowunBatangFont = Gowun_Batang({
  variable: "--font-gowun-batang",
  subsets: ["latin"],
  weight: ["400", "700"],
});

const nanumMyeongjoFont = Nanum_Myeongjo({
  variable: "--font-nanum-myeongjo",
  subsets: ["latin"],
  weight: ["400", "700", "800"],
});

const songMyungFont = Song_Myung({
  variable: "--font-song-myung",
  weight: ["400"],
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
    apple: [{ url: "/images/apple-touch-icon.png", type: "image/png" }],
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
      className={`${bodyFont.variable} ${displayFont.variable} ${zhFont.variable} ${nanumGothicFont.variable} ${gugiFont.variable} ${blackHanFont.variable} ${doHyeonFont.variable} ${juaFont.variable} ${gowunBatangFont.variable} ${nanumMyeongjoFont.variable} ${songMyungFont.variable} h-full`}
    >
      <body className="min-h-full antialiased">
        <VisitTracker />
        {children}
      </body>
    </html>
  );
}
