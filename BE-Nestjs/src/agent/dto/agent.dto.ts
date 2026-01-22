import { IsString, IsOptional, MinLength, MaxLength, IsUUID, IsBoolean } from 'class-validator';

// Simple Agent DTOs for MVP
export class CreateAgentDto {
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsUUID()
  workspaceId: string;

  @IsString()
  @MinLength(10)
  prompt: string; // What the agent should do - single unified prompt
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
  @IsString()
  @MinLength(10)
  prompt?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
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
  @IsString()
  @MinLength(1)
  input: string; // User input for the agent
}

export class QueryExecutionDto {
  @IsOptional()
  @IsUUID()
  agentId?: string;

  @IsOptional()
  @IsString()
  status?: string;
}
