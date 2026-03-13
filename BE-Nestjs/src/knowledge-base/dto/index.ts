import { IsString, IsNotEmpty, IsUUID, IsOptional, IsNumber, Min, Max } from 'class-validator';
import { Transform } from 'class-transformer';

export class UploadFileDto {
  @IsString()
  @IsNotEmpty()
  @IsUUID()
  workspaceId: string;
}

export class DeleteFileDto {
  @IsString()
  @IsNotEmpty()
  @IsUUID()
  fileId: string;
}

export class GetFilesDto {
  @IsString()
  @IsNotEmpty()
  @IsUUID()
  workspaceId: string;

  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number = 10;

  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsNumber()
  @Min(0)
  offset?: number = 0;
}

export class GetFileDto {
  @IsString()
  @IsNotEmpty()
  @IsUUID()
  fileId: string;
}

export class FileCountDto {
  @IsString()
  @IsNotEmpty()
  @IsUUID()
  workspaceId: string;
}

export class CreateFolderDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsOptional()
  @IsString()
  @IsUUID()
  parentId?: string | null;
}

export class UpdateKnowledgeBaseItemDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  name?: string;

  @IsOptional()
  @IsString()
  @IsUUID()
  parentId?: string | null;
}

