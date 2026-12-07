import { redirect } from "next/navigation";

/** 이전 경로 호환 → 동의 요청 발송 */
export default function AdConsentRedirectPage() {
  redirect("/admin/consent-request");
}
