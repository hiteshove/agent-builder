import { IsEnum, IsOptional, IsUUID } from 'class-validator';
import { Permission, PermissionEffect } from '@prisma/client';

export class SetPermissionOverrideDto {
  @IsEnum(Permission)
  permission: Permission;

  @IsEnum(PermissionEffect)
  effect: PermissionEffect;

  @IsOptional()
  @IsUUID()
  companyId?: string;

  @IsOptional()
  @IsUUID()
  workspaceId?: string;
}

