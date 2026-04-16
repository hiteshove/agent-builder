import {
  IsArray,
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

class IngestionCallbackFileDto {
  @IsOptional()
  @IsUUID()
  fileId?: string;

  @IsOptional()
  @IsString()
  filename?: string;

  @IsOptional()
  @IsString()
  mimeType?: string;

  @IsString()
  fileUrlUsed: string;

  @IsOptional()
  @IsIn(['completed', 'failed'])
  status?: 'completed' | 'failed';

  @IsOptional()
  @IsInt()
  @Min(0)
  chunksIndexed?: number;

  @IsOptional()
  @IsString()
  error?: string;
}

class IngestionCallbackMetaDataPatchDto {
  @IsOptional()
  @IsString()
  iframeUrl?: string;

  @IsOptional()
  @IsString()
  sourcesType?: string;

  @IsOptional()
  @IsString()
  sourcesDetail?: string;

  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @IsOptional()
  @IsString()
  webhookUrl?: string;

  @IsOptional()
  @IsString()
  welcomeMessage?: string;
}

export class AgentIngestionCallbackDto {
  @IsString()
  jobId: string;

  @IsUUID()
  agentId: string;

  @IsOptional()
  @IsUUID()
  workspaceId?: string;

  @IsOptional()
  @IsUUID()
  userId?: string;

  @IsIn(['ready', 'failed', 'running', 'queued'])
  status: 'ready' | 'failed' | 'running' | 'queued';

  @IsOptional()
  @IsInt()
  @Min(0)
  totalFiles?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  filesProcessed?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  totalChunksIndexed?: number;

  @IsOptional()
  @IsString()
  error?: string;

  @IsOptional()
  @IsString()
  statusMessage?: string;

  @IsOptional()
  @IsString()
  failureReason?: string;

  @IsOptional()
  @IsString()
  completedAt?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => IngestionCallbackFileDto)
  files?: IngestionCallbackFileDto[];

  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => IngestionCallbackMetaDataPatchDto)
  agentMetaDataPatch?: IngestionCallbackMetaDataPatchDto;
}

