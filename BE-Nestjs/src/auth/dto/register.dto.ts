import { IsEmail, IsOptional, IsEnum, IsString, IsStrongPassword, MinLength } from 'class-validator';
import { Provider } from '@prisma/client';

export class RegisterDto {
  @IsEmail()
  email: string;

  @IsString()
  name: string;

  @IsString()
  @MinLength(8)
  @IsStrongPassword()
  password: string;

  @IsOptional()
  @IsEnum(Provider)
  provider?: Provider = 'LOCAL'; // Default for local registration
}
