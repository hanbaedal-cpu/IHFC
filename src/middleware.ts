import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";
import {
  canAccessMgmt,
  canAccessSiteWork,
  canAccessSystem,
  isBasicRole,
} from "@/lib/auth-roles";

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
];

const SYSTEM_PATH_PREFIX = "/admin/system";

function isMgmtPath(pathname: string) {
  return MGMT_PATH_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

function isSystemPath(pathname: string) {
  return (
    pathname === SYSTEM_PATH_PREFIX ||
    pathname.startsWith(`${SYSTEM_PATH_PREFIX}/`)
  );
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/admin") && pathname !== "/admin/login") {
    const session = await readSession(request);
    const role = session?.role;

    const adminOk =
      role === "admin" ||
      role === "staff" ||
      role === "ceo" ||
      role === "basic" ||
      role === "supervisor";

    if (!adminOk) {
      const url = request.nextUrl.clone();
      const nextPath = `${pathname}${request.nextUrl.search || ""}`;
      url.pathname = "/admin/login";
      url.search = "";
      url.searchParams.set("next", nextPath);
      return NextResponse.redirect(url);
    }

    if (isBasicRole(role)) {
      if (pathname === "/admin") {
        const url = request.nextUrl.clone();
        url.pathname = SYSTEM_PATH_PREFIX;
        url.search = "";
        return NextResponse.redirect(url);
      }
      if (!isSystemPath(pathname)) {
        const url = request.nextUrl.clone();
        url.pathname = SYSTEM_PATH_PREFIX;
        url.search = "";
        return NextResponse.redirect(url);
      }
    }

    if (role === "admin" || role === "staff") {
      if (isSystemPath(pathname) || isMgmtPath(pathname)) {
        const url = request.nextUrl.clone();
        url.pathname = "/admin/cms";
        url.search = "?slug=home";
        return NextResponse.redirect(url);
      }
    }

    if (isMgmtPath(pathname) && !canAccessMgmt(role)) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin/cms";
      url.search = "?slug=home";
      return NextResponse.redirect(url);
    }

    if (isSystemPath(pathname) && !canAccessSystem(role)) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin/cms";
      url.search = "?slug=home";
      return NextResponse.redirect(url);
    }

    if (pathname === "/admin/visits" || pathname.startsWith("/admin/visits/")) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin/system/visits";
      url.search = request.nextUrl.search;
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};