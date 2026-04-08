/**
 * POST /api/chat/session
 * 
 * Internal proxy route — creates a chat session on the AI microservice.
 * The AI_SERVICE_URL env var is server-side only (never exposed to browser).
 */

import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const BACKEND_API_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';
const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8001';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { agentId } = body;

    if (!agentId) {
      return NextResponse.json(
        { message: 'agentId is required' },
        { status: 400 },
      );
    }

    // Forward auth token from the original request
    const cookieStore = await cookies();
    const token =
      req.headers.get('authorization')?.replace('Bearer ', '') ||
      cookieStore.get('auth_token')?.value ||
      '';

    const response = await fetch(`${BACKEND_API_URL}/api/chat/session`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ agentId }),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      return NextResponse.json(
        { message: data.message || 'Failed to create chat session' },
        { status: response.status },
      );
    }

    return NextResponse.json(data);
  } catch (error: unknown) {
    console.error('[/api/chat/session] Error:', error instanceof Error ? error.message : error);
    return NextResponse.json(
      { message: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 },
    );
  }
}
