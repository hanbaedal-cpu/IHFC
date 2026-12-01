import { redirect } from "next/navigation";
import { resolveCmsSlug, cmsAdminHref } from "@/lib/cms-slug";

type Props = {
  searchParams: Promise<{ key?: string }>;
};

export default async function AdminPagesRedirectPage({ searchParams }: Props) {
  const { key } = await searchParams;
  const slug = key ? resolveCmsSlug(key) : "about";
  redirect(cmsAdminHref(slug));
}