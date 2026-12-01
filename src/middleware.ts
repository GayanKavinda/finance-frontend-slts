import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PROTECTED_PATHS = ["/dashboard", "/customers", "/tenders", "/jobs", "/purchase-orders", "/contractors", "/contractor-bills", "/invoices", "/admin", "/profile", "/notifications", "/settings", "/help", "/system-logs"];
const AUTH_PATHS = ["/signin", "/signup", "/forgot-password", "/reset-password", "/account-success"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip middleware for static files and API routes
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/static") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  // Check if it's a protected path
  const isProtectedPath = PROTECTED_PATHS.some((path) => pathname.startsWith(path));
  const isAuthPath = AUTH_PATHS.some((path) => pathname === path);

  // If it's an auth path, allow access (but redirect to dashboard if already logged in)
  if (isAuthPath) {
    // Check if user is already authenticated by calling internal API route
    try {
      const response = await fetch(new URL("/api/user", request.url), {
        method: "GET",
        headers: {
          Cookie: request.headers.get("cookie") || "",
          Accept: "application/json",
        },
        credentials: "include",
      });

      if (response.ok) {
        // User is authenticated, redirect to dashboard
        return NextResponse.redirect(new URL("/dashboard", request.url));
      }
    } catch (error) {
      // If fetch fails, allow access to auth pages
      console.error("Auth check failed:", error);
    }
    return NextResponse.next();
  }

  // If it's a protected path, verify authentication
  if (isProtectedPath) {
    try {
      const response = await fetch(new URL("/api/user", request.url), {
        method: "GET",
        headers: {
          Cookie: request.headers.get("cookie") || "",
          Accept: "application/json",
        },
        credentials: "include",
      });

      if (!response.ok) {
        // Not authenticated, redirect to signin
        const signInUrl = new URL("/signin", request.url);
        signInUrl.searchParams.set("redirect", pathname);
        return NextResponse.redirect(signInUrl);
      }
    } catch (error) {
      console.error("Auth verification failed:", error);
      // On network error, redirect to signin to be safe
      const signInUrl = new URL("/signin", request.url);
      signInUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(signInUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    "/((?!_next/static|_next/image|favicon.ico|public/).*)",
  ],
};