import { redirect } from "next/navigation";

/** 이전 업무관리 경로 → 시스템관리 카카오톡 보내기 */
export default function LegacyKakaoRedirectPage() {
  redirect("/admin/system/kakao");
}
