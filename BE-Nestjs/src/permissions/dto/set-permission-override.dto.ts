import { IsEnum, IsOptional, IsUUID } from 'class-validator';
import { PERMISSIONS, PERMISSION_EFFECTS, Permission, PermissionEffect } from '../permissions.types';

export class SetPermissionOverrideDto {
  @IsEnum(PERMISSIONS as any)
  permission: Permission;

  @IsEnum(PERMISSION_EFFECTS as any)
  effect: PermissionEffect;

  @IsOptional()
  @IsUUID()
  companyId?: string;

  @IsOptional()
  @IsUUID()
  workspaceId?: string;
}

