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
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { randomUUID } from 'crypto';
import { KnowledgeBaseService } from './knowledge-base.service';
import { Response } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { NotSuperAdminGuard } from '../auth/guards/not-super-admin.guard';
import { PermissionGuard } from '../permissions/permission.guard';
import { RequirePermission } from '../permissions/require-permission.decorator';
import { MultipleFileUploadInterceptor } from './interceptors/multiple-file-upload.interceptor';
import { FILE_UPLOAD_JOB, FILE_UPLOAD_QUEUE } from './queues/file-upload.constants';
import { FileUploadJobData } from './queues/file-upload.processor';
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
  private readonly logger = new Logger(KnowledgeBaseController.name);

  constructor(
    private readonly knowledgeBaseService: KnowledgeBaseService,
    private readonly configService: ConfigService,
    @InjectQueue(FILE_UPLOAD_QUEUE) private readonly fileUploadQueue: Queue,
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

    // Validate all files before touching disk
    for (const file of files) {
      this.knowledgeBaseService.validateFile(file);
    }

    // Save all files to disk immediately (buffers are only available during this request)
    const batchId = randomUUID();
    const jobsToAdd: { name: string; data: FileUploadJobData; opts: { jobId: string; removeOnComplete: { age: number }; removeOnFail: { age: number } } }[] = [];

    for (let i = 0; i < files.length; i++) {
      const { filePath, storedFilename } = this.knowledgeBaseService.saveFileToDisk(files[i], i);
      const jobId = `${batchId}_${i}`;

      jobsToAdd.push({
        name: FILE_UPLOAD_JOB,
        data: {
          batchId,
          fileIndex: i,
          filePath,
          originalname: files[i].originalname,
          storedFilename,
          fileSize: files[i].size,
          mimeType: files[i].mimetype,
          workspaceId: uploadFileDto.workspaceId,
          userId: user.id,
          parentId,
        },
        opts: {
          jobId,
          // Retain completed/failed jobs for 10 minutes so the frontend can poll status
          removeOnComplete: { age: 600 },
          removeOnFail: { age: 600 },
        },
      });
    }

    await this.fileUploadQueue.addBulk(jobsToAdd);

    this.logger.log(
      `Enqueued ${files.length} file(s) as batch:${batchId} for workspace ${uploadFileDto.workspaceId} by user ${user.id}`,
    );

    return {
      batchId,
      totalFiles: files.length,
      message: `${files.length} file(s) queued for upload`,
    };
  }

  /**
   * GET /knowledge-base/batch/:batchId?count=N
   * Poll the status of a file upload batch.
   */
  @Get('batch/:batchId')
  async getUploadBatchStatus(
    @Param('batchId') batchId: string,
    @Query('count') count: string,
    @CurrentUser() user: any,
  ) {
    const totalFiles = parseInt(count, 10);
    if (!totalFiles || totalFiles <= 0 || totalFiles > 100) {
      throw new BadRequestException('count must be between 1 and 100');
    }

    const results: any[] = [];
    const errors: string[] = [];
    let completed = 0;
    let failed = 0;
    let active = 0;
    let waiting = 0;

    for (let i = 0; i < totalFiles; i++) {
      const job = await this.fileUploadQueue.getJob(`${batchId}_${i}`);

      if (!job) {
        waiting++;
        continue;
      }

      const state = await job.getState();

      switch (state) {
        case 'completed':
          completed++;
          if (job.returnvalue) results.push(job.returnvalue);
          break;
        case 'failed':
          failed++;
          errors.push(`${job.data.originalname}: ${job.failedReason || 'Unknown error'}`);
          break;
        case 'active':
          active++;
          break;
        default:
          waiting++;
      }
    }

    const isDone = completed + failed === totalFiles;

    return {
      batchId,
      total: totalFiles,
      completed,
      failed,
      active,
      waiting,
      progress: Math.round(((completed + failed) / totalFiles) * 100),
      isDone,
      status: isDone
        ? failed > 0 ? 'completed_with_errors' : 'completed'
        : 'processing',
      results,
      errors,
    };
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
    @Query('preview') preview?: string,
  ) {
    const file = await this.knowledgeBaseService.getDownloadFile(getFileDto.fileId, user.id);
    
    if (preview === 'true') {
      return res.sendFile(file.filePath);
    }
    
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
