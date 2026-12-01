import { redirect } from "next/navigation";
import { cmsAdminHref } from "@/lib/cms-slug";

export default function AdminIndexPage() {
  redirect(cmsAdminHref("home"));
}