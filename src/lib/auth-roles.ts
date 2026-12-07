/** 역할별 메뉴·경로 접근 (클라이언트·미들웨어 공통) */

export function canAccessSiteWork(role?: string) {
  return (
    role === "admin" ||
    role === "staff" ||
    role === "ceo" ||
    role === "supervisor"
  );
}

export function canAccessMgmt(role?: string) {
  return role === "ceo" || role === "supervisor";
}

export function canAccessSystem(role?: string) {
  return role === "basic" || role === "ceo" || role === "supervisor";
}

export function isBasicRole(role?: string) {
  return role === "basic";
}

export function isAdminAreaRole(role?: string) {
  return (
    canAccessSiteWork(role) || canAccessMgmt(role) || canAccessSystem(role)
  );
}