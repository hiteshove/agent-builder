import { IsString, IsNotEmpty } from 'class-validator';

export class OAuthVerifyDto {
  @IsString()
  @IsNotEmpty()
  code: string;
}

export class RefreshTokenDto {
  @IsString()
  @IsNotEmpty()
  refresh_token: string;
}
