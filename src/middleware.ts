import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

const COOKIE_NAME = "ihfc_session";

async function readSession(request: NextRequest) {
  const token = request.cookies.get(COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const secretValue = process.env.AUTH_SECRET;
    if (!secretValue) return null;
    const secret = new TextEncoder().encode(secretValue);
    const { payload } = await jwtVerify(token, secret);
    return payload as { role?: string };
  } catch {
    return null;
  }
}

const MGMT_PATH_PREFIXES = [
  "/admin/rooms",
  "/admin/room-status",
  "/admin/settlements",
  "/admin/visits",
];

function isMgmtPath(pathname: string) {
  return MGMT_PATH_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // TEMP: 이전에 잘못 캐시된 빈 이미지 응답(immutable)을 비우기 위한 임시 조치.
  // 확인 후 제거 예정.
  if (pathname.startsWith("/admin") && pathname !== "/admin/login") {
    const session = await readSession(request);
    const staffOk =
      session &&
      (session.role === "admin" ||
        session.role === "staff" ||
        session.role === "ceo");
    if (!staffOk) {
      const url = request.nextUrl.clone();
      const nextPath = `${pathname}${request.nextUrl.search || ""}`;
      url.pathname = "/admin/login";
      url.search = "";
      url.searchParams.set("next", nextPath);
      const redirect = NextResponse.redirect(url);
      redirect.headers.set("Clear-Site-Data", '"cache"');
      return redirect;
    }
    // 경영관리 메뉴는 ceo만
    if (isMgmtPath(pathname) && session?.role !== "ceo") {
      const url = request.nextUrl.clone();
      url.pathname = "/admin";
      url.search = "";
      const redirect = NextResponse.redirect(url);
      redirect.headers.set("Clear-Site-Data", '"cache"');
      return redirect;
    }
  }

  const response = NextResponse.next();
  response.headers.set("Clear-Site-Data", '"cache"');
  return response;
}

export const config = {
  matcher: ["/admin/:path*"],
};
