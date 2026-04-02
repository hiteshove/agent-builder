/**
 * GET /api/chat/suggestions?agentId=...&sessionId=...
 * 
 * Internal proxy route — fetches chat suggestions from the AI microservice.
 * The AI_SERVICE_URL env var is server-side only (never exposed to browser).
 */

import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8001';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const agentId = searchParams.get('agentId');
    const sessionId = searchParams.get('sessionId');

    if (!agentId) {
      return NextResponse.json(
        { message: 'agentId is required' },
        { status: 400 },
      );
    }

    const cookieStore = await cookies();
    const token =
      req.headers.get('authorization')?.replace('Bearer ', '') ||
      cookieStore.get('auth_token')?.value ||
      '';

    const params = new URLSearchParams({ agentId });
    if (sessionId) params.append('sessionId', sessionId);

    const response = await fetch(
      `${AI_SERVICE_URL}/api/chat/suggestions?${params.toString()}`,
      {
        method: 'GET',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      },
    );

    if (!response.ok) {
      // Suggestions are non-critical — return empty array on failure
      return NextResponse.json({ suggestions: [] });
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error: unknown) {
    console.error('[/api/chat/suggestions] Error:', error instanceof Error ? error.message : error);
    // Non-critical — return empty suggestions
    return NextResponse.json({ suggestions: [] });
  }
}
