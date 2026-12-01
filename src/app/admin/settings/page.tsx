import { redirect } from "next/navigation";

export default function AdminSettingsRedirectPage() {
  redirect("/admin/cms?slug=home");
}
