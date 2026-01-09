import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authConfig } from '@/lib/auth';

// Mock workspace data - in real app, this would come from a database
const mockWorkspaces = [
  {
    id: 'prem-sharmas-workspace',
    name: "Prem Sharma's Workspace",
    description: 'Personal workspace for Prem Sharma',
    userId: '1',
    createdAt: new Date('2024-01-01').toISOString(),
    updatedAt: new Date('2024-01-01').toISOString(),
  },
];

// GET /api/workspaces - Get user's workspaces
export async function GET() {
  try {
    const session = await getServerSession(authConfig);
    
    if (!session?.user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // In real app, filter by user ID from database
    const userId = (session.user as { id?: string }).id;
    const userWorkspaces = mockWorkspaces.filter(ws => ws.userId === userId);
    
    return NextResponse.json({
      success: true,
      data: userWorkspaces,
    });
  } catch (error) {
    console.error('Get workspaces error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST /api/workspaces - Create new workspace
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authConfig);
    
    if (!session?.user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { name, description } = await req.json();

    if (!name || !name.trim()) {
      return NextResponse.json(
        { success: false, error: 'Workspace name is required' },
        { status: 400 }
      );
    }

    // Generate workspace ID from name
    const workspaceId = name.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
    
    // Create new workspace
    const userId = (session.user as { id?: string }).id || 'unknown';
    const newWorkspace = {
      id: workspaceId,
      name: name.trim(),
      description: description?.trim() || '',
      userId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // In real app, save to database
    mockWorkspaces.push(newWorkspace);

    return NextResponse.json({
      success: true,
      data: newWorkspace,
    });
  } catch (error) {
    console.error('Create workspace error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}