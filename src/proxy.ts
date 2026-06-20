import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { AUTH_COOKIE } from "@/lib/pb/constants";

const PROTECTED = [
  "/dashboard",
  "/onboarding",
  "/transactions",
  "/budgets",
  "/goals",
  "/invest",
  "/advisor",
  "/accounts",
  "/settings",
];
const AUTH_PAGES = ["/login", "/signup"];

/** Loosely check the PocketBase auth cookie without a network call (edge-safe). */
function hasValidToken(raw: string | undefined): boolean {
  if (!raw) return false;
  try {
    const { token } = JSON.parse(raw) as { token?: string };
    if (!token) return false;
    const payload = JSON.parse(
      atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")),
    ) as { exp?: number };
    return typeof payload.exp === "number" && payload.exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const valid = hasValidToken(request.cookies.get(AUTH_COOKIE)?.value);

  const isProtected = PROTECTED.some((p) => pathname.startsWith(p));
  const isAuthPage = AUTH_PAGES.some((p) => pathname.startsWith(p));

  if (isProtected && !valid) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("redirect", pathname);
    return NextResponse.redirect(url);
  }

  if (isAuthPage && valid) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/onboarding/:path*",
    "/transactions/:path*",
    "/budgets/:path*",
    "/goals/:path*",
    "/invest/:path*",
    "/advisor/:path*",
    "/accounts/:path*",
    "/settings/:path*",
    "/login",
    "/signup",
  ],
};
