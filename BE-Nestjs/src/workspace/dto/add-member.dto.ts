import { IsString, IsEmail, IsEnum, IsOptional } from 'class-validator';

export enum WorkspaceRole {
  MEMBER = 'member',
  ADMIN = 'admin',
  OWNER = 'owner'
}

export class AddMemberDto {
  @IsEmail()
  email: string;

  @IsOptional()
  @IsEnum(WorkspaceRole)
  role?: WorkspaceRole = WorkspaceRole.MEMBER;
}
