import { Injectable, BadRequestException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ConfigService } from '@nestjs/config';
import { PermissionsService } from '../permissions/permissions.service';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class KnowledgeBaseService {
  private readonly uploadPath: string;
  private readonly maxFileUpload: number;
  private readonly allowedFileTypes: string[];

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
    private permissionsService: PermissionsService,
  ) {
    this.uploadPath = this.configService.get<string>('UPLOAD_PATH', './uploads');
    this.maxFileUpload = this.configService.get<number>('MAX_FILE_UPLOAD', 10 * 1024 * 1024); // 10MB default
    this.allowedFileTypes = this.configService.get<string>('ALLOWED_FILE_TYPES', 'pdf,doc,docx,txt,jpg,jpeg,png').split(',');
    
    // Ensure upload directory exists
    if (!fs.existsSync(this.uploadPath)) {
      fs.mkdirSync(this.uploadPath, { recursive: true });
    }
  }

  async uploadFile(file: Express.Multer.File, workspaceId: string, userId: string) {
    // Validate file
    this.validateFile(file);

    // Generate unique filename
    const timestamp = Date.now();
    const uniqueFilename = `${timestamp}-${file.originalname}`;
    const filePath = path.join(this.uploadPath, uniqueFilename);

    // Save file to disk
    fs.writeFileSync(filePath, file.buffer);

    // Save file metadata to database
    const fileRecord = await this.prisma.knowledgeBaseFile.create({
      data: {
        filename: file.originalname,
        storedFilename: uniqueFilename,
        filePath: filePath,
        fileSize: file.size,
        mimeType: file.mimetype,
        workspaceId: workspaceId,
        uploadedBy: userId,
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-ignore - new field added in Prisma schema
        name: file.originalname,
      } as any,
    });

    return this.mapFileRecord(fileRecord);
  }

  private validateFile(file: Express.Multer.File): void {
    // Check file size
    if (file.size > this.maxFileUpload) {
      const maxSizeMB = Math.round(this.maxFileUpload / (1024 * 1024));
      throw new BadRequestException(`File too large. Maximum size: ${maxSizeMB}MB`);
    }

    // Check file type
    const fileExtension = path.extname(file.originalname).toLowerCase().slice(1);
    if (!this.allowedFileTypes.includes(fileExtension)) {
      throw new BadRequestException(`File type .${fileExtension} not allowed. Allowed: ${this.allowedFileTypes.join(', ')}`);
    }
  }

  async deleteFile(fileId: string, userId: string) {
    // Find the file record
    const fileRecord = await this.prisma.knowledgeBaseFile.findUnique({
      where: { id: fileId },
      select: { id: true, filePath: true, workspaceId: true, uploadedBy: true },
    });

    if (!fileRecord) {
      throw new NotFoundException('File not found');
    }

    await this.assertPermission(userId, fileRecord.workspaceId, 'KB_DELETE');

    // Delete file from disk
    if (fs.existsSync(fileRecord.filePath)) {
      fs.unlinkSync(fileRecord.filePath);
    }

    // Delete file record from database
    await this.prisma.knowledgeBaseFile.delete({
      where: { id: fileId },
    });

    return { message: 'File deleted successfully' };
  }

  async getFiles(workspaceId: string, userId: string) {
    await this.assertPermission(userId, workspaceId, 'KB_VIEW');

    const files = await this.prisma.knowledgeBaseFile.findMany({
      where: { workspaceId },
      // @ts-ignore - 'name' and 'parentId' exist in updated Prisma schema
      select: {
        id: true,
        filename: true,
        name: true,
        fileSize: true,
        mimeType: true,
        parentId: true,
        uploadedAt: true,
        uploadedBy: true,
      },
      orderBy: { uploadedAt: 'desc' },
    } as any);

    return files.map((file) => this.mapFileRecord(file));
  }

  async getFileById(fileId: string, userId: string) {
    const file = await this.prisma.knowledgeBaseFile.findUnique({
      where: { id: fileId },
    });

    if (!file) {
      throw new NotFoundException('File not found');
    }

    await this.assertPermission(userId, file.workspaceId, 'KB_VIEW');

    return this.mapFileRecord(file);
  }

  async getFileCount(workspaceId: string, userId: string) {
    await this.assertPermission(userId, workspaceId, 'KB_VIEW');

    const currentCount = await this.prisma.knowledgeBaseFile.count({
      where: { workspaceId }
    });

    return {
      currentCount,
      maxCount: null, // No limit
      remainingCount: null // No limit
    };
  }

  async uploadMultipleFiles(files: Express.Multer.File[], workspaceId: string, userId: string) {

    const uploadResults: any[] = [];
    const errors: string[] = [];

    for (let i = 0; i < files.length; i++) {
      try {
        const file = files[i];
        
        // Validate file using the shared validation method
        this.validateFile(file);

        // Generate unique filename
        const timestamp = Date.now();
        const uniqueFilename = `${timestamp}-${i}-${file.originalname}`;
        const filePath = path.join(this.uploadPath, uniqueFilename);

        // Save file to disk
        fs.writeFileSync(filePath, file.buffer);

        // Save file metadata to database
        const fileRecord = await this.prisma.knowledgeBaseFile.create({
          data: {
            filename: file.originalname,
            storedFilename: uniqueFilename,
            filePath: filePath,
            fileSize: file.size,
            mimeType: file.mimetype,
            workspaceId: workspaceId,
            uploadedBy: userId,
            // eslint-disable-next-line @typescript-eslint/ban-ts-comment
            // @ts-ignore - new field added in Prisma schema
            name: file.originalname,
          } as any,
        });

        uploadResults.push(this.mapFileRecord(fileRecord));
      } catch (error) {
        errors.push(`File ${i + 1} (${files[i].originalname}): ${error.message}`);
      }
    }

    return {
      success: uploadResults.length,
      failed: errors.length,
      total: files.length,
      uploadedFiles: uploadResults,
      errors: errors,
      message: `Successfully uploaded ${uploadResults.length}/${files.length} files`
    };
  }

  private mapFileRecord(record: any) {
    const isFolder = record.mimeType === 'application/x-directory';

    return {
      id: record.id,
      filename: record.filename ?? '',
      name: record.name || record.filename || '',
      fileSize: record.fileSize ?? 0,
      size: record.fileSize ?? 0,
      mimeType: record.mimeType,
      type: isFolder ? 'folder' : this.detectTypeFromMime(record.mimeType),
      parentId: record.parentId ?? null,
      uploadedAt: record.uploadedAt,
      uploadedBy: record.uploadedBy,
    };
  }

  private detectTypeFromMime(mime: string): string {
    if (mime === 'application/x-directory') return 'folder';
    if (mime === 'application/pdf') return 'pdf';
    if (mime.startsWith('image/')) return 'image';
    if (mime.startsWith('text/')) return 'text';
    return 'file';
  }

  async createFolder(
    workspaceId: string,
    dto: { name: string; parentId?: string | null },
    userId: string,
  ) {
    const name = dto.name.trim();
    if (!name) {
      throw new BadRequestException('Folder name is required');
    }

    if (dto.parentId) {
      const parent = await this.prisma.knowledgeBaseFile.findUnique({
        where: { id: dto.parentId },
      });

      if (!parent) {
        throw new BadRequestException('Parent folder not found');
      }

      if (parent.workspaceId !== workspaceId) {
        throw new BadRequestException('Parent folder is in different workspace');
      }

      if (parent.mimeType !== 'application/x-directory') {
        throw new BadRequestException('Parent must be a folder');
      }
    }

    const folder = await this.prisma.knowledgeBaseFile.create({
      data: {
        filename: '',
        storedFilename: '',
        filePath: '',
        fileSize: 0,
        mimeType: 'application/x-directory',
        workspaceId,
        uploadedBy: userId,
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-ignore - new field added in Prisma schema
        name,
        parentId: dto.parentId ?? null,
      } as any,
    });

    return this.mapFileRecord(folder);
  }

  async updateKnowledgeBaseItem(
    fileId: string,
    dto: { name?: string; parentId?: string | null },
    userId: string,
  ) {
    if (dto.name === undefined && dto.parentId === undefined) {
      throw new BadRequestException('At least one field (name or parentId) is required');
    }

    const item = await this.prisma.knowledgeBaseFile.findUnique({
      where: { id: fileId },
    });

    if (!item) {
      throw new NotFoundException('Item not found');
    }

    await this.assertPermission(userId, item.workspaceId, 'KB_EDIT');

    const data: any = {};

    if (dto.name !== undefined) {
      const trimmed = dto.name.trim();
      if (!trimmed) {
        throw new BadRequestException('Name cannot be empty');
      }
      data.name = trimmed;
    }

    if (dto.parentId !== undefined) {
      if (dto.parentId === null) {
        data.parentId = null;
      } else {
        const parent = await this.prisma.knowledgeBaseFile.findUnique({
          where: { id: dto.parentId },
        });

        if (!parent) {
          throw new BadRequestException('Target folder not found');
        }

        if (parent.workspaceId !== item.workspaceId) {
          throw new BadRequestException('Target folder is in different workspace');
        }

        if (parent.mimeType !== 'application/x-directory') {
          throw new BadRequestException('Target must be a folder');
        }

        data.parentId = dto.parentId;
      }
    }

    const updated = await this.prisma.knowledgeBaseFile.update({
      where: { id: fileId },
      data,
    });

    return this.mapFileRecord(updated);
  }

  private async assertPermission(
    userId: string,
    workspaceId: string,
    permission: 'KB_VIEW' | 'KB_CREATE' | 'KB_EDIT' | 'KB_DELETE',
  ) {
    const decision = await this.permissionsService.check({
      userId,
      permission,
      scope: { type: 'workspace', workspaceId },
    });

    if (!decision.allowed) {
      throw new ForbiddenException('You do not have permission to access knowledge base resources');
    }
  }

}
