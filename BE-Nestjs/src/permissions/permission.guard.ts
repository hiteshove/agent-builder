import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PermissionsService } from './permissions.service';
import { REQUIRE_PERMISSION_KEY, RequirePermissionMetadata } from './require-permission.decorator';

@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly permissionsService: PermissionsService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const meta = this.reflector.getAllAndOverride<RequirePermissionMetadata>(
      REQUIRE_PERMISSION_KEY,
      [context.getHandler(), context.getClass()],
    );

    // If no permission required, allow through.
    if (!meta) return true;

    const request = context.switchToHttp().getRequest();
    const user = request.user;
    if (!user?.id) {
      throw new ForbiddenException('Authentication required');
    }

    const scope = (() => {
      if (meta.scope.type === 'global') return { type: 'global' as const };

      const container =
        meta.scope.from === 'body' ? request.body :
        meta.scope.from === 'param' ? request.params :
        request.query;

      const raw = container?.[meta.scope.key];
      const id = typeof raw === 'string' ? raw : String(raw ?? '');
      if (!id) {
        throw new ForbiddenException(`Missing ${meta.scope.type} scope id`);
      }

      return meta.scope.type === 'workspace'
        ? ({ type: 'workspace' as const, workspaceId: id })
        : ({ type: 'company' as const, companyId: id });
    })();

    const decision = await this.permissionsService.check({
      userId: user.id,
      permission: meta.permission,
      scope,
    });

    if (!decision.allowed) {
      throw new ForbiddenException('You do not have permission to perform this action');
    }

    return true;
  }
}

