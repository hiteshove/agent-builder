import type { Permission, PermissionEffect, WorkspaceRole } from '@prisma/client';

export { Permission, PermissionEffect } from '@prisma/client';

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

