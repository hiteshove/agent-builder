import {
  IsString,
  IsNotEmpty,
  IsUUID,
  IsOptional,
  IsNumber,
  Min,
  Max,
  IsArray,
  ArrayNotEmpty,
} from 'class-validator';
import { Transform } from 'class-transformer';

export class UploadFileDto {
  @IsString()
  @IsNotEmpty()
  @IsUUID()
  workspaceId: string;

  @IsOptional()
  @IsUUID()
  parentId?: string | null;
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

export class GetChildrenDto {
  @IsOptional()
  @IsUUID()
  parentId?: string | null;

  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number = 50;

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

export class MoveKnowledgeBaseItemsDto {
  @IsArray()
  @ArrayNotEmpty()
  @IsUUID('all', { each: true })
  itemIds: string[];

  @IsOptional()
  @IsUUID()
  targetParentId?: string | null;
}

export class DeleteKnowledgeBaseItemsDto {
  @IsArray()
  @ArrayNotEmpty()
  @IsUUID('all', { each: true })
  itemIds: string[];
}

