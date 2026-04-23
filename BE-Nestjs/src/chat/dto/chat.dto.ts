import { Type } from 'class-transformer';
import {
  IsArray,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  MinLength,
  ValidateNested,
} from 'class-validator';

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

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ChatHistoryMessageDto)
  chatHistory?: ChatHistoryMessageDto[];
}

export class ChatHistoryMessageDto {
  @IsString()
  @MinLength(1)
  role: string;

  @IsString()
  @MinLength(1)
  content: string;

  @IsOptional()
  @IsString()
  timestamp?: string;
}

