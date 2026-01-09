import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const code = searchParams.get("code");
  const error = searchParams.get("error");
  const errorDescription = searchParams.get("error_description");

  // Get the base URL from NEXTAUTH_URL or construct from request
  const baseUrl =
    process.env.NEXTAUTH_URL ||
    `${request.nextUrl.protocol}//${request.headers.get("host")}`;

  // Handle OAuth errors
  if (error) {
    console.error("Azure AD OAuth error:", error, errorDescription);
    return NextResponse.redirect(
      new URL(
        `/auth/sso-login/callback?error=${encodeURIComponent(error)}`,
        baseUrl
      )
    );
  }

  // If we have an authorization code, redirect to frontend callback handler
  if (code) {
    // Redirect to frontend callback page with the code
    return NextResponse.redirect(
      new URL(
        `/auth/sso-login/callback?code=${encodeURIComponent(code)}`,
        baseUrl
      )
    );
  }

  // No code or error, redirect to login
  return NextResponse.redirect(
    new URL("/auth/sso-login/callback?error=missing_code", baseUrl)
  );
}
