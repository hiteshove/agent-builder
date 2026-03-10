import { NextResponse } from 'next/server';

export async function GET() {
    const clientId = process.env.GITHUB_CLIENT_ID;
    const redirectUri = process.env.GITHUB_CALLBACK_URL;
    const scope = 'repo read:user';
    
    // Construct the GitHub authorization URL
    // client_id must be provided
    if (!clientId) {
        console.error('GITHUB_CLIENT_ID is not defined in environment variables');
        return NextResponse.redirect(new URL('/settings?error=github_config_missing', process.env.NEXTAUTH_URL || 'http://localhost:3000'));
    }

    const githubAuthUrl = `https://github.com/login/oauth/authorize?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri || '')}&scope=${scope}&state=github_connector`;
    
    return NextResponse.redirect(githubAuthUrl);
}
