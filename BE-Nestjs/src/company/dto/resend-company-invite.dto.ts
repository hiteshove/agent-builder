import { IsOptional, IsString, MinLength } from 'class-validator';

export class ResendCompanyInviteDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  inviteId?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  userId?: string;
}
