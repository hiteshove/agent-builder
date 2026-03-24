import { useCallback, useMemo } from 'react';
import {
  canAccessTeamSettings,
  canAccessWorkspaceSettings,
  canInviteMembers,
  hasPermission,
  resolveEffectivePermissions,
  type AppPermission,
  type AppRole,
} from '@/config/permissions';
import { useAppSelector } from '@/store/hooks';

const normalizeRole = (role?: string | null): AppRole => {
  if (role === 'owner' || role === 'admin' || role === 'member') {
    return role;
  }

  return 'member';
};

export const usePermissions = () => {
  const authUser = useAppSelector((state) => state.auth.user);
  const fallbackRole = useAppSelector((state) => state.userProfile.companyRole);

  const resolvedRoleSource = authUser?.companyRole ?? fallbackRole ?? null;

  const role = useMemo<AppRole>(() => normalizeRole(resolvedRoleSource), [resolvedRoleSource]);

  const effectivePermissions = useMemo(
    () =>
      resolveEffectivePermissions({
        role: resolvedRoleSource,
        apiPermissions: authUser?.permissions,
      }),
    [authUser?.permissions, resolvedRoleSource],
  );

  const permissionsSet = useMemo(
    () => new Set<AppPermission>(effectivePermissions),
    [effectivePermissions],
  );

  const can = useCallback(
    (permission: AppPermission) => hasPermission(permission, permissionsSet),
    [permissionsSet],
  );

  const canCreateWorkspace = can('WORKSPACE_CREATE');
  const canEditWorkspace = can('WORKSPACE_EDIT');
  const canDeleteWorkspace = can('WORKSPACE_DELETE');
  const canViewWorkspace = can('WORKSPACE_VIEW');

  const canViewTeamSettings = canAccessTeamSettings(role);
  const canViewWorkspaceSettings = canAccessWorkspaceSettings(permissionsSet);

  return {
    role,
    effectivePermissions,
    permissionsSet,
    can,
    canInviteMembers: canInviteMembers(role),
    canManageWorkspace: canCreateWorkspace || canEditWorkspace || canDeleteWorkspace,
    canViewWorkspace,
    canCreateWorkspace,
    canEditWorkspace,
    canDeleteWorkspace,
    canViewWorkspaceSettings,
    canViewTeamSettings,
  };
};
