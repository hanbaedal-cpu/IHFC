import { redirect } from "next/navigation";

export default function LegacyVisitsRedirectPage() {
  redirect("/admin/system/visits");
}