import { Injectable } from '@nestjs/common';
import { WorkspaceRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { Permission, PermissionCheckInput, PermissionDecision } from './permissions.types';

@Injectable()
export class PermissionsService {
  constructor(private readonly prisma: PrismaService) { }

  /**
   * Evaluates permission using:
   * - membership + role defaults (RBAC)
   * - user-level overrides (DENY/ALLOW) applied last, DENY wins
   */
  async check(input: PermissionCheckInput): Promise<PermissionDecision> {
    const { userId, permission, scope } = input;

    // 1) Pull relevant override (scope-specific first, then global)
    const override = await (this.prisma as any).userPermissionOverride.findFirst({
      where: {
        userId,
        permission,
        ...(scope.type === 'workspace'
          ? { workspaceId: scope.workspaceId }
          : scope.type === 'company'
            ? { companyId: scope.companyId }
            : { workspaceId: null, companyId: null }),
      },
      orderBy: { updatedAt: 'desc' },
      select: { effect: true },
    });

    if (override?.effect === 'DENY') {
      return { allowed: false, reason: 'override_deny', appliedOverride: override, roleEvaluated: null };
    }
    if (override?.effect === 'ALLOW') {
      return { allowed: true, reason: 'override_allow', appliedOverride: override, roleEvaluated: null };
    }

    // 2) RBAC fallback (currently implemented for workspace scope)
    if (scope.type === 'workspace') {
      const membership = await this.prisma.userWorkspace.findFirst({
        where: { userId, workspaceId: scope.workspaceId },
        select: { role: true },
      });

      if (!membership) {
        return { allowed: false, reason: 'no_membership', roleEvaluated: null };
      }

      const role = membership.role;
      const allowed = this.isAllowedByWorkspaceRole(role, permission);
      return {
        allowed,
        reason: allowed ? 'role_allow' : 'role_deny',
        roleEvaluated: role,
      };
    }

    if (scope.type === 'company') {
      const membership = await (this.prisma as any).userCompany.findFirst({
        where: { userId, companyId: scope.companyId },
        select: { role: true },
      });

      if (!membership) {
        return { allowed: false, reason: 'no_membership', roleEvaluated: null };
      }

      const allowed = this.isAllowedByCompanyRole(membership.role, permission);
      return {
        allowed,
        reason: allowed ? 'role_allow' : 'role_deny',
        roleEvaluated: null,
      };
    }

    // 3) Default deny for unsupported scopes
    return { allowed: false, reason: 'role_deny', roleEvaluated: null };
  }

  private isAllowedByWorkspaceRole(role: WorkspaceRole, permission: Permission): boolean {
    switch (permission) {
      case 'AGENT_CREATE':
        return role !== 'viewer';
      case 'AGENT_VIEW':
        return role !== 'viewer';
      case 'AGENT_EDIT':
        return role === 'owner' || role === 'admin';
      case 'AGENT_DELETE':
        return role === 'owner' || role === 'admin';
      case 'WORKSPACE_CREATE':
        return role === 'owner' || role === 'admin';
      case 'WORKSPACE_VIEW':
        return true;
      case 'WORKSPACE_EDIT':
        return role === 'owner' || role === 'admin';
      case 'WORKSPACE_DELETE':
        return role === 'owner';
      case 'KB_VIEW':
        return true;
      case 'KB_CREATE':
        return role === 'owner' || role === 'admin';
      case 'KB_EDIT':
        return role === 'owner' || role === 'admin';
      case 'KB_DELETE':
        return role === 'owner' || role === 'admin';
      default:
        return false;
    }
  }

  private isAllowedByCompanyRole(role: 'owner' | 'admin' | 'member', permission: Permission): boolean {
    switch (permission) {
      case 'WORKSPACE_CREATE':
        return role === 'owner' || role === 'admin';
      default:
        return false;
    }
  }
}

