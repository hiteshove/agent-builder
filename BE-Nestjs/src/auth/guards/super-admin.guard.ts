import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';

@Injectable()
export class SuperAdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user || user.globalRole !== 'SUPER_ADMIN') {
      throw new ForbiddenException('Only Super Admins can perform this action');
    }

    return true;
  }
}

