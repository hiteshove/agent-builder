import { IsEmail, IsEnum, IsOptional, IsString, MinLength } from 'class-validator';

export class InviteMemberSuperAdminDto {
  @IsString()
  @MinLength(1)
  companyId: string;

  @IsEmail()
  email: string;

  @IsOptional()
  @IsEnum({ admin: 'admin', member: 'member' } as any)
  role?: 'admin' | 'member';
}
