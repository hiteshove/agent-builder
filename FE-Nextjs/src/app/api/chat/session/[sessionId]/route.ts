import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const BACKEND_API_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';
const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8001';

export async function GET(req: NextRequest, { params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params;
  try {
    const cookieStore = await cookies();
    const token =
      req.headers.get('authorization')?.replace('Bearer ', '') ||
      cookieStore.get('auth_token')?.value ||
      '';

    const response = await fetch(`${BACKEND_API_URL}/api/chat/session/${sessionId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      return NextResponse.json(
        { message: data.message || 'Failed to fetch session' },
        { status: response.status },
      );
    }

    return NextResponse.json(data);
  } catch (error: unknown) {
    console.error('[/api/chat/session/[sessionId]] Error:', error instanceof Error ? error.message : error);
    return NextResponse.json(
      { message: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 },
    );
  }
}
