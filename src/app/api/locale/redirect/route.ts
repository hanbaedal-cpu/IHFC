import { NextResponse } from "next/server";
import { LOCALE_COOKIE, LOCALES, type Locale } from "@/lib/i18n/types";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const locale = searchParams.get("locale") as Locale | null;
  const next = searchParams.get("next") || "/sitemap";
  const safeNext = next.startsWith("/") ? next : "/sitemap";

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