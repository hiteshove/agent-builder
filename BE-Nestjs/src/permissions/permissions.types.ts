import type { WorkspaceRole } from '@prisma/client';

export type Permission =
  | 'AGENT_CREATE'
  | 'AGENT_VIEW'
  | 'AGENT_EDIT'
  | 'AGENT_DELETE'
  | 'WORKSPACE_CREATE'
  | 'WORKSPACE_VIEW'
  | 'WORKSPACE_EDIT'
  | 'WORKSPACE_DELETE'
  | 'KB_VIEW'
  | 'KB_CREATE'
  | 'KB_EDIT'
  | 'KB_DELETE';

export type PermissionEffect = 'ALLOW' | 'DENY';

export const PERMISSIONS: readonly Permission[] = [
  'AGENT_CREATE',
  'AGENT_VIEW',
  'AGENT_EDIT',
  'AGENT_DELETE',
  'WORKSPACE_CREATE',
  'WORKSPACE_VIEW',
  'WORKSPACE_EDIT',
  'WORKSPACE_DELETE',
  'KB_VIEW',
  'KB_CREATE',
  'KB_EDIT',
  'KB_DELETE',
] as const;

export const PERMISSION_EFFECTS: readonly PermissionEffect[] = ['ALLOW', 'DENY'] as const;

export type PermissionScope =
  | { type: 'workspace'; workspaceId: string }
  | { type: 'company'; companyId: string }
  | { type: 'global' };

export interface PermissionCheckInput {
  userId: string;
  permission: Permission;
  scope: PermissionScope;
}

export interface PermissionDecision {
  allowed: boolean;
  reason: 'override_deny' | 'override_allow' | 'role_allow' | 'role_deny' | 'no_membership';
  appliedOverride?: {
    effect: PermissionEffect;
  };
  roleEvaluated?: WorkspaceRole | null;
}

