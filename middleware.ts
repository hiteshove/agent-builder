import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";

export async function middleware(req: NextRequest) {
  const pathname = req.nextUrl.pathname;
  const searchParams = req.nextUrl.searchParams;

  // Skip middleware for RSC requests to avoid redirect loops
  if (searchParams.has("_rsc")) {
    return NextResponse.next();
  }

  // Check for NextAuth session token
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  const isAuthenticated = Boolean(token);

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
