import {
  Controller,
  Post,
  Delete,
  Get,
  Patch,
  Param,
  Query,
  UseInterceptors,
  UploadedFiles,
  BadRequestException,
  UseGuards,
  Body,
  Res,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { KnowledgeBaseService } from './knowledge-base.service';
import { Response } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { NotSuperAdminGuard } from '../auth/guards/not-super-admin.guard';
import { PermissionGuard } from '../permissions/permission.guard';
import { RequirePermission } from '../permissions/require-permission.decorator';
import { MultipleFileUploadInterceptor } from './interceptors/multiple-file-upload.interceptor';
import {
  UploadFileDto,
  DeleteFileDto,
  GetFilesDto,
  GetFileDto,
  FileCountDto,
  CreateFolderDto,
  UpdateKnowledgeBaseItemDto,
  GetChildrenDto,
  MoveKnowledgeBaseItemsDto,
  DeleteKnowledgeBaseItemsDto,
} from './dto';

@Controller('knowledge-base')
@UseGuards(JwtAuthGuard, NotSuperAdminGuard)
export class KnowledgeBaseController {
  constructor(
    private readonly knowledgeBaseService: KnowledgeBaseService,
    private readonly configService: ConfigService,
  ) {}

  @Post('upload/:workspaceId')
  @UseGuards(PermissionGuard)
  @RequirePermission('KB_CREATE', { type: 'workspace', from: 'param', key: 'workspaceId' })
  @UseInterceptors(MultipleFileUploadInterceptor)
  async uploadFiles(
    @UploadedFiles() files: Express.Multer.File[],
    @Param() uploadFileDto: UploadFileDto,
    @Body() body: { parentId?: string | null },
    @CurrentUser() user: any,
  ) {
    if (!files || files.length === 0) {
      throw new BadRequestException('No files provided');
    }

    const parentId = body?.parentId === '' ? null : (body?.parentId ?? null);

    // Handle single file upload
    if (files.length === 1) {
      return this.knowledgeBaseService.uploadFile(files[0], uploadFileDto.workspaceId, user.id, parentId);
    }

    // Handle multiple file upload
    if (files.length > 5) {
      throw new BadRequestException('Maximum 5 files can be uploaded at once');
    }

    return this.knowledgeBaseService.uploadMultipleFiles(files, uploadFileDto.workspaceId, user.id, parentId);
  }

  @Delete('file/:fileId')
  async deleteFile(
    @Param() deleteFileDto: DeleteFileDto,
    @CurrentUser() user: any,
  ) {
    return this.knowledgeBaseService.deleteFile(deleteFileDto.fileId, user.id);
  }

  @Delete('items')
  async bulkDeleteFiles(
    @Body() body: DeleteKnowledgeBaseItemsDto,
    @CurrentUser() user: any,
  ) {
    return this.knowledgeBaseService.bulkDeleteFiles(body.itemIds, user.id);
  }

  @Get('files/:workspaceId')
  @UseGuards(PermissionGuard)
  @RequirePermission('KB_VIEW', { type: 'workspace', from: 'param', key: 'workspaceId' })
  async getFiles(@Param() getFilesDto: GetFilesDto, @CurrentUser() user: any) {
    return this.knowledgeBaseService.getFiles(getFilesDto.workspaceId, user.id);
  }

  @Get('children/:workspaceId')
  @UseGuards(PermissionGuard)
  @RequirePermission('KB_VIEW', { type: 'workspace', from: 'param', key: 'workspaceId' })
  async getChildren(
    @Param('workspaceId') workspaceId: string,
    @Query() query: GetChildrenDto,
    @CurrentUser() user: any,
  ) {
    return this.knowledgeBaseService.getChildren(
      workspaceId,
      user.id,
      query.parentId ?? null,
      query.limit ?? 50,
      query.offset ?? 0,
    );
  }

  @Get('file/:fileId')
  async getFile(@Param() getFileDto: GetFileDto, @CurrentUser() user: any) {
    return this.knowledgeBaseService.getFileById(getFileDto.fileId, user.id);
  }

  @Get('download/:fileId')
  async downloadFile(
    @Param() getFileDto: GetFileDto,
    @CurrentUser() user: any,
    @Res() res: Response,
  ) {
    const file = await this.knowledgeBaseService.getDownloadFile(getFileDto.fileId, user.id);
    return res.download(file.filePath, file.filename);
  }

  @Get('count/:workspaceId')
  @UseGuards(PermissionGuard)
  @RequirePermission('KB_VIEW', { type: 'workspace', from: 'param', key: 'workspaceId' })
  async getFileCount(@Param() fileCountDto: FileCountDto, @CurrentUser() user: any) {
    return this.knowledgeBaseService.getFileCount(fileCountDto.workspaceId, user.id);
  }

  @Post('folder/:workspaceId')
  @UseGuards(PermissionGuard)
  @RequirePermission('KB_CREATE', { type: 'workspace', from: 'param', key: 'workspaceId' })
  async createFolder(
    @Param() uploadFileDto: UploadFileDto,
    @Body() body: CreateFolderDto,
    @CurrentUser() user: any,
  ) {
    return this.knowledgeBaseService.createFolder(
      uploadFileDto.workspaceId,
      body,
      user.id,
    );
  }

  @Patch('item/:fileId')
  async updateKnowledgeBaseItem(
    @Param() getFileDto: GetFileDto,
    @Body() body: UpdateKnowledgeBaseItemDto,
    @CurrentUser() user: any,
  ) {
    return this.knowledgeBaseService.updateKnowledgeBaseItem(
      getFileDto.fileId,
      body,
      user.id,
    );
  }

  @Patch('items/move')
  async moveKnowledgeBaseItems(
    @Body() body: MoveKnowledgeBaseItemsDto,
    @CurrentUser() user: any,
  ) {
    return this.knowledgeBaseService.moveKnowledgeBaseItems(body.itemIds, body.targetParentId ?? null, user.id);
  }

}
