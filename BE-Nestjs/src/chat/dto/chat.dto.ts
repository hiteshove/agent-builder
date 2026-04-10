import { IsString, IsUUID, MinLength, IsOptional, IsObject } from 'class-validator';

export class StartChatSessionDto {
  @IsUUID()
  agentId: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

export class SendChatMessageDto {
  @IsString()
  @MinLength(1)
  sessionId: string;

  @IsString()
  @MinLength(1)
  message: string;
}

