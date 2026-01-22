import { IsEmail, IsString, IsOptional, IsEnum, MinLength, IsNotEmpty, IsStrongPassword } from 'class-validator';
import { Provider } from '@prisma/client';

export class CreateUserDto {
  @IsEmail()
  email: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  name: string;

  @IsOptional()
  @IsString()
  @MinLength(8)
  @IsStrongPassword()
  password?: string;

  @IsOptional()
  @IsEnum(Provider)
  provider?: Provider;

  @IsOptional()
  @IsString()
  providerId?: string;
}

