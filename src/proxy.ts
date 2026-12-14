import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { COOKIES } from "@/server/config";

const PORTAL = /^\/(admin|requester|supplier|driver|carrier)(\/|$)/;
const SHIDBAR_PAGE = /^\/shidbar(\/|$)/;
const SHIDBAR_API = /^\/api\/v1\/shidbar(\/|$)/;
const SHIDBAR_PORT = "3019";

function isShidbarSurface(pathname: string) {
  return SHIDBAR_PAGE.test(pathname) || SHIDBAR_API.test(pathname);
}

function hostnameOf(request: NextRequest) {
  const raw = request.headers.get("x-forwarded-host") || request.headers.get("host") || request.nextUrl.host;
  const host = raw.split(",")[0]?.trim() || "127.0.0.1";
  if (host.startsWith("[")) return host.slice(0, host.indexOf("]") + 1);
  return host.split(":")[0] || "127.0.0.1";
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (isShidbarSurface(pathname)) {
    const target = new URL(`${pathname}${request.nextUrl.search}`, `http://${hostnameOf(request)}:${SHIDBAR_PORT}`);
    return NextResponse.redirect(target);
  }

  const session = request.cookies.get(COOKIES.session);
  if (PORTAL.test(pathname) && !session) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  const response = NextResponse.next();
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Permissions-Policy", "camera=(self), microphone=(), geolocation=(self)");
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|health|.*\\.(?:svg|png|jpg|jpeg|gif|webp|mp4|webm|mov)$).*)"],
};
