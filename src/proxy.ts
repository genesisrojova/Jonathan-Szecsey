import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";
import { AFTER_LOGIN_COOKIE, afterLoginPath } from "@/lib/after-login";

const PUBLIC = ["/login", "/setup", "/forgot", "/reset", "/api/cron"];

// First line of defence: send signed-out visitors to /login.
// Every page, route and action also checks the session itself (requireUser).
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (PUBLIC.some((p) => pathname === p || pathname.startsWith(p + "/"))) return NextResponse.next();
  const token = request.cookies.get("ah_session")?.value;
  if (token && process.env.AUTH_SECRET) {
    try {
      await jwtVerify(token, new TextEncoder().encode(process.env.AUTH_SECRET));
      return NextResponse.next();
    } catch {}
  }
  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  const response = NextResponse.redirect(url);
  const back = afterLoginPath(pathname);
  if (back) response.cookies.set(AFTER_LOGIN_COOKIE, back, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 600 });
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|manifest.webmanifest).*)"],
};
