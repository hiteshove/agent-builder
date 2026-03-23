import { IsString, IsStrongPassword, MinLength } from 'class-validator';

export class SetPasswordFromInviteDto {
  @IsString()
  token: string;

  @IsString()
  @MinLength(8)
  @IsStrongPassword()
  password: string;
}
