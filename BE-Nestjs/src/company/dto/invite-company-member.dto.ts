import { IsArray, IsEmail, IsEnum, IsOptional, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { Permission, PermissionEffect } from '@prisma/client';

export class PermissionOverrideInputDto {
  @IsEnum(Permission)
  permission: Permission;

  @IsEnum(PermissionEffect)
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

