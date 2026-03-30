import { IsEmail, IsString, MinLength } from 'class-validator';

export class InviteOwnerDto {
  @IsString()
  @MinLength(1)
  companyId: string;

  @IsEmail()
  email: string;
}
