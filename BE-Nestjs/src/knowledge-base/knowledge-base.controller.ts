import {
  Controller,
  Post,
  Delete,
  Get,
  Patch,
  Param,
  UseInterceptors,
  UploadedFiles,
  BadRequestException,
  UseGuards,
  Body,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { KnowledgeBaseService } from './knowledge-base.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { NotSuperAdminGuard } from '../auth/guards/not-super-admin.guard';
import { MultipleFileUploadInterceptor } from './interceptors/multiple-file-upload.interceptor';
import {
  UploadFileDto,
  DeleteFileDto,
  GetFilesDto,
  GetFileDto,
  FileCountDto,
  CreateFolderDto,
  UpdateKnowledgeBaseItemDto,
} from './dto';

@Controller('knowledge-base')
@UseGuards(JwtAuthGuard, NotSuperAdminGuard)
export class KnowledgeBaseController {
  constructor(
    private readonly knowledgeBaseService: KnowledgeBaseService,
    private readonly configService: ConfigService,
  ) {}

  @Post('upload/:workspaceId')
  @UseInterceptors(MultipleFileUploadInterceptor)
  async uploadFiles(
    @UploadedFiles() files: Express.Multer.File[],
    @Param() uploadFileDto: UploadFileDto,
    @CurrentUser() user: any,
  ) {
    if (!files || files.length === 0) {
      throw new BadRequestException('No files provided');
    }

    // Handle single file upload
    if (files.length === 1) {
      return this.knowledgeBaseService.uploadFile(files[0], uploadFileDto.workspaceId, user.id);
    }

    // Handle multiple file upload
    if (files.length > 5) {
      throw new BadRequestException('Maximum 5 files can be uploaded at once');
    }

    return this.knowledgeBaseService.uploadMultipleFiles(files, uploadFileDto.workspaceId, user.id);
  }

  @Delete('file/:fileId')
  async deleteFile(
    @Param() deleteFileDto: DeleteFileDto,
    @CurrentUser() user: any,
  ) {
    return this.knowledgeBaseService.deleteFile(deleteFileDto.fileId, user.id);
  }

  @Get('files/:workspaceId')
  async getFiles(@Param() getFilesDto: GetFilesDto) {
    return this.knowledgeBaseService.getFiles(getFilesDto.workspaceId);
  }

  @Get('file/:fileId')
  async getFile(@Param() getFileDto: GetFileDto) {
    return this.knowledgeBaseService.getFileById(getFileDto.fileId);
  }

  @Get('count/:workspaceId')
  async getFileCount(@Param() fileCountDto: FileCountDto) {
    return this.knowledgeBaseService.getFileCount(fileCountDto.workspaceId);
  }

  @Post('folder/:workspaceId')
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

}
