import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';

/**
 * Enforces platform/tenant separation:
 * - Super Admin can manage platform-level resources (e.g. companies)
 * - Super Admin must not access tenant-internal data (workspaces/agents/files/etc.)
 */
@Injectable()
export class NotSuperAdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (user?.globalRole === 'SUPER_ADMIN') {
      throw new ForbiddenException('Super Admin cannot access tenant internal data');
    }

    return true;
  }
}

