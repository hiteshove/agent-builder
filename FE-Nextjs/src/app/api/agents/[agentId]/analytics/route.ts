/**
 * GET /api/agents/[agentId]/analytics?period=7d|30d|90d
 *
 * Internal proxy route — forwards the analytics request to the primary backend.
 * The backend should implement: GET /agents/:agentId/analytics?period=7d|30d|90d
 *
 * See AgentAnalyticsData in AgentAnalyticsPage.tsx for the expected response shape.
 */

import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const BACKEND_API_URL =
  process.env.BACKEND_URL ||
  process.env.BACKEND_API_URL ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  'http://nest-app:8000';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ agentId: string }> },
) {
  try {
    const { agentId } = await params;
    const period = req.nextUrl.searchParams.get('period') || '30d';

    const cookieStore = await cookies();
    const token =
      req.headers.get('authorization')?.replace('Bearer ', '') ||
      cookieStore.get('auth_token')?.value ||
      '';

    const backendUrl = `${BACKEND_API_URL}/api/agents/${agentId}/analytics?period=${period}`;

    const response = await fetch(backendUrl, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      return NextResponse.json(
        { message: data.message || 'Failed to fetch analytics' },
        { status: response.status },
      );
    }

    return NextResponse.json(data);
  } catch (error: unknown) {
    console.error('[/api/agents/[agentId]/analytics] Error:', error instanceof Error ? error.message : error);
    return NextResponse.json(
      { message: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 },
    );
  }
}
