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

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/admin") && pathname !== "/admin/login") {
    const session = await readSession(request);
    const ok =
      session &&
      (session.role === "admin" ||
        session.role === "staff" ||
        session.role === "supervisor");
    if (!ok) {
      const url = request.nextUrl.clone();
      const nextPath = `${pathname}${request.nextUrl.search || ""}`;
      url.pathname = "/admin/login";
      url.search = "";
      url.searchParams.set("next", nextPath);
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
