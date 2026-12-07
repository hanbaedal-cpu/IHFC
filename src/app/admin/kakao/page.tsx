import { redirect } from "next/navigation";

/** 이전 경로 호환 → 시스템관리 카카오톡 보내기 */
export default function KakaoRedirectPage() {
  redirect("/admin/system/kakao");
}
