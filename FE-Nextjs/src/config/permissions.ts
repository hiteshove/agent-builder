import type { Permission } from '@/types/api';

export type AppPermission = Permission;
export type AppRole = 'owner' | 'admin' | 'member';

export const ROLE_DEFAULT_PERMISSIONS: Record<AppRole, readonly AppPermission[]> = {
  owner: [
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
  ],
  admin: [
    'AGENT_CREATE',
    'AGENT_VIEW',
    'AGENT_EDIT',
    'AGENT_DELETE',
    'WORKSPACE_CREATE',
    'WORKSPACE_VIEW',
    'WORKSPACE_EDIT',
    'KB_VIEW',
    'KB_CREATE',
    'KB_EDIT',
    'KB_DELETE',
  ],
  member: [
    'AGENT_CREATE',
    'AGENT_VIEW',
    'AGENT_EDIT',
    'AGENT_DELETE',
    'WORKSPACE_VIEW',
    'KB_VIEW',
    'KB_CREATE',
    'KB_EDIT',
    'KB_DELETE',
  ],
};

const toAppRole = (role?: string | null): AppRole => {
  if (role === 'owner' || role === 'admin' || role === 'member') {
    return role;
  }

  return 'member';
};

export const getDefaultPermissionsForRole = (role?: string | null): readonly AppPermission[] => {
  return ROLE_DEFAULT_PERMISSIONS[toAppRole(role)];
};

export const resolveEffectivePermissions = ({
  role,
  apiPermissions,
}: {
  role?: string | null;
  apiPermissions?: AppPermission[] | null;
}): AppPermission[] => {
  if (Array.isArray(apiPermissions) && apiPermissions.length > 0) {
    return Array.from(new Set(apiPermissions));
  }

  return [...getDefaultPermissionsForRole(role)];
};

export const hasPermission = (
  permission: AppPermission,
  effectivePermissions: ReadonlySet<AppPermission> | readonly AppPermission[],
): boolean => {
  if ('has' in effectivePermissions) {
    return effectivePermissions.has(permission);
  }

  return effectivePermissions.includes(permission);
};

export const canInviteMembers = (role?: string | null): boolean => {
  return toAppRole(role) === 'owner' || toAppRole(role) === 'admin';
};

export const canAccessTeamSettings = (role?: string | null): boolean => {
  return toAppRole(role) !== 'member';
};

export const canAccessWorkspaceSettings = (
  effectivePermissions: ReadonlySet<AppPermission> | readonly AppPermission[],
): boolean => {
  return hasPermission('WORKSPACE_VIEW', effectivePermissions);
};
