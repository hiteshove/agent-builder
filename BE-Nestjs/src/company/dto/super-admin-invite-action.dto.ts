import { IsString, MinLength } from 'class-validator';

export class SuperAdminInviteActionDto {
  @IsString()
  @MinLength(1)
  companyId: string;

  @IsString()
  @MinLength(1)
  inviteId: string;
}
