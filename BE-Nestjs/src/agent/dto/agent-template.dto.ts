import { IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';

export class CreateAgentTemplateDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  title: string;

  @IsString()
  @IsNotEmpty()
  icon: string;

  @IsString()
  @IsNotEmpty()
  iconBackgroundColor: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(4)
  prompt: string;
}

export class UpdateAgentTemplateDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  title?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  icon?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  iconBackgroundColor?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MinLength(4)
  prompt?: string;
}

