import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth";

const PUBLIC_PATHS = [
  "/login",
  "/privacy",
  "/data-deletion",
  "/robots.txt",
  "/logo.png",
  "/icon.png",
  "/apple-icon.png",
  "/favicon.ico",
  "/api/auth/login",
  "/api/auth/logout",
  "/api/trigger-publish",
];

function isPublicPath(pathname: string): boolean {
  if (pathname.startsWith("/_next/")) return true;
  return PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (isPublicPath(pathname)) {
    const res = NextResponse.next();
    res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive, nosnippet");
    return res;
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const valid = await verifySessionToken(token);

  if (valid) {
    const res = NextResponse.next();
    res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive, nosnippet");
    return res;
  }

  if (pathname.startsWith("/api/")) {
    return NextResponse.json(
      { error: "Unauthorized. Please log in." },
      { status: 401, headers: { "X-Robots-Tag": "noindex, nofollow, noarchive, nosnippet" } }
    );
  }

  const loginUrl = new URL("/login", request.url);
  if (pathname !== "/") {
    loginUrl.searchParams.set("next", `${pathname}${search}`);
  }
  const redirectRes = NextResponse.redirect(loginUrl);
  redirectRes.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive, nosnippet");
  return redirectRes;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
