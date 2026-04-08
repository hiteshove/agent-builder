/**
 * POST /api/chat/message
 * 
 * Internal proxy route — sends a chat message to the AI microservice.
 * The AI_SERVICE_URL env var is server-side only (never exposed to browser).
 */

import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8001';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { sessionId, message } = body;

    if (!sessionId || !message) {
      return NextResponse.json(
        { message: 'sessionId and message are required' },
        { status: 400 },
      );
    }

    const cookieStore = await cookies();
    const token =
      req.headers.get('authorization')?.replace('Bearer ', '') ||
      cookieStore.get('auth_token')?.value ||
      '';

    const response = await fetch(`${AI_SERVICE_URL}/api/chat/message`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ sessionId, message }),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      return NextResponse.json(
        { message: data.message || 'Failed to send message' },
        { status: response.status },
      );
    }

    return NextResponse.json(data);
  } catch (error: unknown) {
    console.error('[/api/chat/message] Error:', error instanceof Error ? error.message : error);
    return NextResponse.json(
      { message: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 },
    );
  }
}
