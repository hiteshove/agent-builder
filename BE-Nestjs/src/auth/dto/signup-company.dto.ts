import { IsBoolean, IsEmail, IsString, IsStrongPassword, MinLength } from 'class-validator';

export class SignupCompanyDto {
  @IsEmail()
  workEmail: string;

  @IsString()
  @MinLength(8)
  @IsStrongPassword()
  password: string;

  @IsString()
  @MinLength(2)
  fullName: string;

  @IsString()
  @MinLength(1)
  companyName: string;

  @IsBoolean()
  agreeToTerms: boolean;
}

