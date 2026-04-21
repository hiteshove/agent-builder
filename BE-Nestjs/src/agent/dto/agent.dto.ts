import {
  IsString, IsOptional, MinLength, MaxLength,
  IsUUID, IsBoolean, ValidateNested, IsArray,
} from 'class-validator';
import { Type } from 'class-transformer';

export class WorkflowIdentityDto {
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsOptional()
  @IsString()
  toneOfVoice?: string;
}

export class WorkflowKnowledgeBaseDto {
  @IsOptional()
  @IsString()
  dataSource?: string;

  @IsOptional()
  @IsString()
  sourceUrl?: string;

  @IsOptional()
  @IsString()
  syncFrequency?: string;

  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  files?: string[];
}

export class WorkflowLogicDto {
  @IsOptional()
  @IsString()
  decisionTree?: string;

  @IsOptional()
  @IsString()
  apiConnectors?: string;

  @IsOptional()
  @IsString()
  safetyGuardrails?: string;
}

export class WorkflowOutputDto {
  @IsOptional()
  @IsString()
  format?: string;

  @IsOptional()
  @IsString()
  webhookConfig?: string;
}

export class WorkflowConfigDto {
  @ValidateNested()
  @Type(() => WorkflowIdentityDto)
  identity: WorkflowIdentityDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => WorkflowKnowledgeBaseDto)
  knowledgeBase?: WorkflowKnowledgeBaseDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => WorkflowLogicDto)
  logic?: WorkflowLogicDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => WorkflowOutputDto)
  output?: WorkflowOutputDto;
}

export class CreateAgentDto {
  @IsUUID()
  workspaceId: string;

  @ValidateNested()
  @Type(() => WorkflowConfigDto)
  workflowConfig: WorkflowConfigDto;
}

export class UpdateAgentDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @ValidateNested()
  @Type(() => WorkflowConfigDto)
  workflowConfig?: WorkflowConfigDto;
}

export class QueryAgentDto {
  @IsOptional()
  @IsUUID()
  workspaceId?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

// Execution DTOs
export class ExecuteAgentDto {
  @IsUUID()
  agentId: string;

  @IsString()
  @MinLength(1)
  input: string;
}

export class QueryExecutionDto {
  @IsOptional()
  @IsUUID()
  agentId?: string;

  @IsOptional()
  @IsString()
  status?: string;
}

export class RetryAgentCreationDto {
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  fileIds?: string[];
}
