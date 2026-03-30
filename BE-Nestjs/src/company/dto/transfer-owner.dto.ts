import { IsEmail, IsString, MinLength } from 'class-validator';

export class TransferOwnerDto {
  @IsString()
  @MinLength(1)
  companyId: string;

  @IsEmail()
  email: string;
}
