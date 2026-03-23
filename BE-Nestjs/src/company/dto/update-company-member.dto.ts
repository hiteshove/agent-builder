import { IsArray, IsEnum, IsOptional, IsString, IsUrl, MinLength, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { PermissionOverrideInputDto } from './invite-company-member.dto';

export class UpdateCompanyMemberDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  name?: string;

  @IsOptional()
  @IsUrl()
  profilePictureUrl?: string;

  @IsOptional()
  @IsEnum({ admin: 'admin', member: 'member' } as any)
  role?: 'admin' | 'member';

  /**
   * Optional per-user overrides upserted at default workspace scope.
   */
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PermissionOverrideInputDto)
  overrides?: PermissionOverrideInputDto[];
}

