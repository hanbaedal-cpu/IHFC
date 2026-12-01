import { notFound, redirect } from "next/navigation";
import { isLocale } from "@/lib/i18n/locale";
import type { Locale } from "@/lib/i18n/types";

type Props = {
  params: Promise<{ locale: string }>;
};

/** Carebase형 URL: /ko/sitemap → 쿠키 언어 맞춘 뒤 /sitemap */
export default async function LocaleSitemapRedirect({ params }: Props) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale = raw as Locale;

  redirect(`/api/locale/redirect?locale=${locale}&next=/sitemap`);
}