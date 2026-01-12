import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ConfigService } from '@nestjs/config';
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
      },
    });

    return {
      id: fileRecord.id,
      filename: fileRecord.filename,
      fileSize: fileRecord.fileSize,
      mimeType: fileRecord.mimeType,
      uploadedAt: fileRecord.uploadedAt,
    };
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
    });

    if (!fileRecord) {
      throw new NotFoundException('File not found');
    }

    // Check if user has permission to delete (you might want to add workspace membership check)
    // For now, we'll allow deletion if the user uploaded the file
    if (fileRecord.uploadedBy !== userId) {
      throw new BadRequestException('You do not have permission to delete this file');
    }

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

  async getFiles(workspaceId: string) {
    return this.prisma.knowledgeBaseFile.findMany({
      where: { workspaceId },
      select: {
        id: true,
        filename: true,
        fileSize: true,
        mimeType: true,
        uploadedAt: true,
        uploadedBy: true,
      },
      orderBy: { uploadedAt: 'desc' },
    });
  }

  async getFileById(fileId: string) {
    const file = await this.prisma.knowledgeBaseFile.findUnique({
      where: { id: fileId },
    });

    if (!file) {
      throw new NotFoundException('File not found');
    }

    return file;
  }

  async getFileCount(workspaceId: string) {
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
          },
        });

        uploadResults.push({
          id: fileRecord.id,
          filename: fileRecord.filename,
          fileSize: fileRecord.fileSize,
          mimeType: fileRecord.mimeType,
          uploadedAt: fileRecord.uploadedAt,
        });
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

}
