import { NextRequest, NextResponse } from "next/server";

const AUTH_TOKEN_COOKIE_NAME = "auth_token";

function isProbablyAuthenticated(authToken: string | undefined): boolean {
  if (!authToken) return false;

  // Prefer checking JWT expiry if this is a JWT; otherwise treat as not-authenticated.
  // Note: this is a UX guard; backend APIs must still validate the token.
  const parts = authToken.split(".");
  if (parts.length !== 3) return false;

  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "===".slice((base64.length + 3) % 4);
    const payloadJson = atob(padded);
    const payload = JSON.parse(payloadJson) as { exp?: number };

    if (!payload.exp) return true;
    const nowSeconds = Math.floor(Date.now() / 1000);
    return payload.exp > nowSeconds;
  } catch {
    return false;
  }
}

export async function middleware(req: NextRequest) {
  const pathname = req.nextUrl.pathname;

  // Determine auth from the app's own cookie-based token (set by `api.login`).
  const authToken = req.cookies.get(AUTH_TOKEN_COOKIE_NAME)?.value;
  const isAuthenticated = isProbablyAuthenticated(authToken);

  // Allow access to API routes, static files, etc.
  if (
    pathname.startsWith("/api/") ||
    pathname.startsWith("/_next/") ||
    pathname.startsWith("/favicon.ico") ||
    pathname.match(/\.(png|jpg|jpeg|gif|svg|ico|css|js|woff|woff2)$/i) ||
    pathname.startsWith("/.well-known/")
  ) {
    return NextResponse.next();
  }

  // Handle root path: redirect based on auth status
  if (pathname === "/") {
    if (isAuthenticated) {
      return NextResponse.redirect(new URL("/chat", req.url));
    } else {
      return NextResponse.redirect(new URL("/login", req.url));
    }
  }

  // Redirect authenticated users away from auth pages
  if (isAuthenticated) {
    if (pathname === "/login" || pathname === "/register") {
      return NextResponse.redirect(new URL("/chat", req.url));
    }
  }

  // Allow access to auth pages for unauthenticated users
  if (!isAuthenticated && (pathname === "/login" || pathname === "/register")) {
    return NextResponse.next();
  }

  // Protect all other routes - redirect to login if not authenticated
  if (!isAuthenticated) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder files (images, etc.)
     */
    "/((?!api|_next/static|_next/image|_next/webpack-hmr|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js)$).*)",
  ],
};
