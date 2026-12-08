import { NextResponse } from "next/server";
import { LOCALE_COOKIE, LOCALES, type Locale } from "@/lib/i18n/types";

/** 같은 사이트 내부 경로만 허용 (//evil 등 오픈 리다이렉트 차단) */
function safeInternalPath(next: string) {
  if (!next.startsWith("/")) return "/sitemap";
  if (next.startsWith("//") || next.startsWith("/\\")) return "/sitemap";
  if (next.includes("://")) return "/sitemap";
  return next;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const locale = searchParams.get("locale") as Locale | null;
  const next = searchParams.get("next") || "/sitemap";
  const safeNext = safeInternalPath(next);

  if (!locale || !LOCALES.includes(locale)) {
    return NextResponse.redirect(new URL("/sitemap", request.url));
  }

  const response = NextResponse.redirect(new URL(safeNext, request.url));
  response.cookies.set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
  return response;
}
