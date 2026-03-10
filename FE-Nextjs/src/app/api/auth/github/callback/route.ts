import { NextResponse } from 'next/server';

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code');
    const state = searchParams.get('state');

    const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';

    if (!code) {
        return NextResponse.redirect(new URL('/settings?error=no_code&tab=connectors', baseUrl));
    }

    // Exchange code for token
    const clientId = process.env.GITHUB_CLIENT_ID;
    const clientSecret = process.env.GITHUB_CLIENT_SECRET;

    try {
        const response = await fetch('https://github.com/login/oauth/access_token', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
            },
            body: JSON.stringify({
                client_id: clientId,
                client_secret: clientSecret,
                code,
            }),
        });

        const data = await response.json();

        if (data.access_token) {
            // Successfully got the access token
            // In a real-world scenario, you'd send this token to your backend API to save it
            // For now, redirect back to the settings page with a success message
            return NextResponse.redirect(new URL('/settings?tab=connectors&connector=github&status=success', baseUrl));
        } else {
            console.error('GitHub token exchange failed:', data);
            return NextResponse.redirect(new URL('/settings?error=token_exchange_failed&tab=connectors', baseUrl));
        }
    } catch (error) {
        console.error('GitHub OAuth error:', error);
        return NextResponse.redirect(new URL('/settings?error=internal_error&tab=connectors', baseUrl));
    }
}
