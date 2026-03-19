import { IsArray, IsEmail, IsEnum, IsOptional, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { PERMISSIONS, PERMISSION_EFFECTS, Permission, PermissionEffect } from '../../permissions/permissions.types';

export class PermissionOverrideInputDto {
  @IsEnum(PERMISSIONS as any)
  permission: Permission;

  @IsEnum(PERMISSION_EFFECTS as any)
  effect: PermissionEffect;
}

export class InviteCompanyMemberDto {
  @IsEmail()
  email: string;

  @IsEnum({ admin: 'admin', member: 'member' } as any)
  role: 'admin' | 'member';

  /**
   * Optional per-user overrides applied at the default workspace scope.
   * DENY wins over role defaults.
   */
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PermissionOverrideInputDto)
  overrides?: PermissionOverrideInputDto[];
}

