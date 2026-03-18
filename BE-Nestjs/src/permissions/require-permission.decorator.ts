import { SetMetadata } from '@nestjs/common';
import { Permission } from './permissions.types';

export const REQUIRE_PERMISSION_KEY = 'require_permission';

export type PermissionScopeSource =
  | { type: 'workspace'; from: 'body' | 'param' | 'query'; key: string }
  | { type: 'company'; from: 'body' | 'param' | 'query'; key: string }
  | { type: 'global' };

export interface RequirePermissionMetadata {
  permission: Permission;
  scope: PermissionScopeSource;
}

export function RequirePermission(permission: Permission, scope: PermissionScopeSource) {
  return SetMetadata(REQUIRE_PERMISSION_KEY, { permission, scope } satisfies RequirePermissionMetadata);
}

