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
    this.allowedFileTypes = this.configService
      .get<string>('ALLOWED_FILE_TYPES', 'pdf,csv,txt,text,md')
      .split(',')
      .map((ext) => ext.trim().toLowerCase())
      .filter(Boolean);
    
    // Ensure upload directory exists
    if (!fs.existsSync(this.uploadPath)) {
      fs.mkdirSync(this.uploadPath, { recursive: true });
    }
  }

  async uploadFile(
    file: Express.Multer.File,
    workspaceId: string,
    userId: string,
    parentId: string | null,
  ) {
    // Validate file
    this.validateFile(file);

    const normalizedParentId = parentId === '' ? null : parentId;

    if (normalizedParentId) {
      const parent = await this.prisma.knowledgeBaseFile.findUnique({
        where: { id: normalizedParentId },
        select: { id: true, workspaceId: true, mimeType: true },
      });

      if (!parent) {
        throw new BadRequestException('Parent folder not found');
      }

      if (parent.workspaceId !== workspaceId) {
        throw new BadRequestException('Parent folder is in different workspace');
      }

      if (!this.isFolderRecord(parent)) {
        throw new BadRequestException('Parent must be a folder');
      }
    }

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
        parentId: normalizedParentId ?? null,
      } as any,
    });

    return this.mapFileRecord(fileRecord);
  }

  validateFile(file: Express.Multer.File): void {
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

  /**
   * Saves file buffer to disk and returns the stored path + filename.
   * Call validateFile() before this to ensure the file is acceptable.
   */
  saveFileToDisk(file: Express.Multer.File, index: number): { filePath: string; storedFilename: string } {
    const timestamp = Date.now();
    const storedFilename = `${timestamp}-${index}-${file.originalname}`;
    const filePath = path.join(this.uploadPath, storedFilename);
    fs.writeFileSync(filePath, file.buffer);
    return { filePath, storedFilename };
  }

  /**
   * Creates a database record for a file that is already on disk.
   * Used by the BullMQ processor to persist metadata after queuing.
   */
  async createFileRecord(data: {
    filePath: string;
    originalname: string;
    storedFilename: string;
    fileSize: number;
    mimeType: string;
    workspaceId: string;
    userId: string;
    parentId: string | null;
  }) {
    const fileRecord = await this.prisma.knowledgeBaseFile.create({
      data: {
        filename: data.originalname,
        storedFilename: data.storedFilename,
        filePath: data.filePath,
        fileSize: data.fileSize,
        mimeType: data.mimeType,
        workspaceId: data.workspaceId,
        uploadedBy: data.userId,
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-ignore - new field added in Prisma schema
        name: data.originalname,
        parentId: data.parentId ?? null,
      } as any,
    });

    return this.mapFileRecord(fileRecord);
  }

  async deleteFile(fileId: string, userId: string) {
    const fileRecord = await this.prisma.knowledgeBaseFile.findUnique({
      where: { id: fileId },
      select: {
        id: true,
        filePath: true,
        workspaceId: true,
        uploadedBy: true,
        mimeType: true,
        deletedAt: true,
      },
    });

    if (!fileRecord) {
      throw new NotFoundException('File not found');
    }
    if ((fileRecord as any).deletedAt) {
      throw new NotFoundException('File not found');
    }

    await this.assertPermission(userId, fileRecord.workspaceId, 'KB_DELETE');

    const idsToDelete = await this.collectDescendantIds(fileId, fileRecord.workspaceId);

    // Soft-delete the database records (disk files will be cleaned up by scheduled cleanup job).
    await this.prisma.softDeleteMany('knowledgeBaseFile', { id: { in: idsToDelete } });

    return { message: 'File deleted successfully' };
  }

  async bulkDeleteFiles(itemIds: string[], userId: string) {
    if (!itemIds || itemIds.length === 0) {
      throw new BadRequestException('No items provided');
    }

    const uniqueItemIds = Array.from(new Set(itemIds));
    const items = await this.prisma.knowledgeBaseFile.findMany({
      where: { id: { in: uniqueItemIds }, deletedAt: null as any },
      select: { id: true, workspaceId: true },
    });

    if (items.length !== uniqueItemIds.length) {
      throw new BadRequestException('One or more items not found');
    }

    const workspaceId = items[0]?.workspaceId;
    if (!workspaceId) {
      throw new BadRequestException('Invalid workspace');
    }

    if (items.some((item) => item.workspaceId !== workspaceId)) {
      throw new BadRequestException('All items must belong to the same workspace');
    }

    await this.assertPermission(userId, workspaceId, 'KB_DELETE');

    // Expand selected items to include descendants (folders), then dedupe.
    const idsToDeleteSet = new Set<string>();
    for (const id of uniqueItemIds) {
      const descendantIds = await this.collectDescendantIds(id, workspaceId);
      descendantIds.forEach((childId) => idsToDeleteSet.add(childId));
    }

    const idsToDelete = Array.from(idsToDeleteSet);

    // Soft-delete records (disk files will be cleaned up by scheduled cleanup job).
    await this.prisma.softDeleteMany('knowledgeBaseFile', { id: { in: idsToDelete } });

    return {
      deletedCount: idsToDelete.length,
      message: 'Items deleted successfully',
    };
  }

  async getFiles(workspaceId: string, userId: string) {
    await this.assertPermission(userId, workspaceId, 'KB_VIEW');

    const files = await this.prisma.knowledgeBaseFile.findMany({
      where: { workspaceId, deletedAt: null as any },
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
    if ((file as any).deletedAt) {
      throw new NotFoundException('File not found');
    }

    await this.assertPermission(userId, file.workspaceId, 'KB_VIEW');

    return this.mapFileRecord(file);
  }

  async getDownloadFile(fileId: string, userId: string) {
    const file = await this.prisma.knowledgeBaseFile.findUnique({
      where: { id: fileId },
      select: {
        id: true,
        filename: true,
        name: true,
        filePath: true,
        workspaceId: true,
        mimeType: true,
        deletedAt: true,
      },
    });

    if (!file) {
      throw new NotFoundException('File not found');
    }
    if ((file as any).deletedAt) {
      throw new NotFoundException('File not found');
    }

    await this.assertPermission(userId, file.workspaceId, 'KB_VIEW');

    if (this.isFolderRecord(file)) {
      throw new BadRequestException('Folders cannot be downloaded');
    }

    if (!file.filePath || !fs.existsSync(file.filePath)) {
      throw new NotFoundException('File content not found on disk');
    }

    return {
      filePath: file.filePath,
      filename: file.filename || file.name || 'download',
    };
  }

  /**
   * Internal download resolver for AI ingestion jobs.
   * Access is validated at controller level via shared ingestion token.
   */
  async getDownloadFileForIngestion(fileId: string) {
    const file = await this.prisma.knowledgeBaseFile.findUnique({
      where: { id: fileId },
      select: {
        id: true,
        filename: true,
        name: true,
        filePath: true,
        mimeType: true,
        deletedAt: true,
      },
    });

    if (!file) {
      throw new NotFoundException('File not found');
    }
    if ((file as any).deletedAt) {
      throw new NotFoundException('File not found');
    }

    if (this.isFolderRecord(file)) {
      throw new BadRequestException('Folders cannot be downloaded');
    }

    if (!file.filePath || !fs.existsSync(file.filePath)) {
      throw new NotFoundException('File content not found on disk');
    }

    return {
      filePath: file.filePath,
      filename: file.filename || file.name || 'download',
    };
  }

  async getFileCount(workspaceId: string, userId: string) {
    await this.assertPermission(userId, workspaceId, 'KB_VIEW');

    const currentCount = await this.prisma.knowledgeBaseFile.count({
      where: { workspaceId, deletedAt: null as any }
    });

    return {
      currentCount,
      maxCount: null, // No limit
      remainingCount: null // No limit
    };
  }

  async uploadMultipleFiles(
    files: Express.Multer.File[],
    workspaceId: string,
    userId: string,
    parentId: string | null,
  ) {
    const normalizedParentId = parentId === '' ? null : parentId;

    if (normalizedParentId) {
      const parent = await this.prisma.knowledgeBaseFile.findUnique({
        where: { id: normalizedParentId },
        select: { id: true, workspaceId: true, mimeType: true },
      });

      if (!parent) {
        throw new BadRequestException('Parent folder not found');
      }
      if (parent.workspaceId !== workspaceId) {
        throw new BadRequestException('Parent folder is in different workspace');
      }
      if (!this.isFolderRecord(parent)) {
        throw new BadRequestException('Parent must be a folder');
      }
    }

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
            parentId: normalizedParentId ?? null,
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

  private isFolderRecord(record: { mimeType?: string | null; type?: any } | null | undefined): boolean {
    // Prefer explicit enum type when present; otherwise fall back to mimeType.
    if (record?.type) return record.type === 'FOLDER';
    return record?.mimeType === 'application/x-directory';
  }

  private mapFileRecord(record: any) {
    const isFolder = this.isFolderRecord(record);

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
      if ((parent as any).deletedAt) {
        throw new BadRequestException('Parent folder not found');
      }

      if (parent.workspaceId !== workspaceId) {
        throw new BadRequestException('Parent folder is in different workspace');
      }

      if (!this.isFolderRecord(parent)) {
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
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-ignore - Prisma enum field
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
    if ((item as any).deletedAt) {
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
        if (dto.parentId === item.id) {
          throw new BadRequestException('Cannot move an item into itself');
        }

        const parent = await this.prisma.knowledgeBaseFile.findUnique({
          where: { id: dto.parentId },
        });

        if (!parent) {
          throw new BadRequestException('Target folder not found');
        }
        if ((parent as any).deletedAt) {
          throw new BadRequestException('Target folder not found');
        }

        if (parent.workspaceId !== item.workspaceId) {
          throw new BadRequestException('Target folder is in different workspace');
        }

        if (!this.isFolderRecord(parent)) {
          throw new BadRequestException('Target must be a folder');
        }

        // Prevent circular hierarchy: do not move an item into its own descendant.
        const isDescendant = await this.isDescendant(item.id, dto.parentId);
        if (isDescendant) {
          throw new BadRequestException('Cannot move an item into its own descendant');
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

  async getChildren(
    workspaceId: string,
    userId: string,
    parentId: string | null,
    limit: number,
    offset: number,
  ) {
    await this.assertPermission(userId, workspaceId, 'KB_VIEW');

    const children = await this.prisma.knowledgeBaseFile.findMany({
      where: { workspaceId, parentId, deletedAt: null as any },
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
      take: limit,
      skip: offset,
    });

    const childIds = children.map((c) => c.id);

    // Direct children count for each returned item (for UI badges).
    const countsByParentId: Record<string, number> = {};
    if (childIds.length > 0) {
      const grouped = await this.prisma.knowledgeBaseFile.groupBy({
        by: ['parentId'],
        where: { workspaceId, parentId: { in: childIds }, deletedAt: null as any },
        _count: { _all: true },
      });

      for (const row of grouped) {
        // parentId can't be null here because of the `in: childIds` filter.
        if (row.parentId) countsByParentId[row.parentId] = row._count._all;
      }
    }

    return children.map((child) => ({
      ...this.mapFileRecord(child),
      childCount: countsByParentId[child.id] ?? 0,
    }));
  }

  async moveKnowledgeBaseItems(
    itemIds: string[],
    targetParentId: string | null,
    userId: string,
  ) {
    if (itemIds.length === 0) {
      throw new BadRequestException('No items provided');
    }

    const uniqueItemIds = Array.from(new Set(itemIds));

    const items = await this.prisma.knowledgeBaseFile.findMany({
      where: { id: { in: uniqueItemIds }, deletedAt: null as any },
      select: { id: true, workspaceId: true, mimeType: true, parentId: true },
    });

    if (items.length !== uniqueItemIds.length) {
      throw new BadRequestException('One or more items not found');
    }

    const workspaceId = items[0]?.workspaceId;
    if (!workspaceId) throw new BadRequestException('Invalid workspace');

    if (items.some((i) => i.workspaceId !== workspaceId)) {
      throw new BadRequestException('All items must belong to the same workspace');
    }

    await this.assertPermission(userId, workspaceId, 'KB_EDIT');

    if (targetParentId !== null) {
      if (items.some((i) => i.id === targetParentId)) {
        throw new BadRequestException('Cannot move an item into itself');
      }

      const targetParent = await this.prisma.knowledgeBaseFile.findUnique({
        where: { id: targetParentId },
        select: { id: true, workspaceId: true, mimeType: true },
      });

      if (!targetParent) {
        throw new BadRequestException('Target folder not found');
      }
      if ((targetParent as any).deletedAt) {
        throw new BadRequestException('Target folder not found');
      }
      if (targetParent.workspaceId !== workspaceId) {
        throw new BadRequestException('Target folder is in different workspace');
      }
      if (!this.isFolderRecord(targetParent)) {
        throw new BadRequestException('Target must be a folder');
      }

      // Prevent circular hierarchy.
      for (const item of items) {
        const isDescendant = await this.isDescendant(item.id, targetParentId);
        if (isDescendant) {
          throw new BadRequestException('Cannot move an item into its own descendant');
        }
      }
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.knowledgeBaseFile.updateMany({
        where: { id: { in: uniqueItemIds } },
        data: { parentId: targetParentId },
      });
    });

    const updated = await this.prisma.knowledgeBaseFile.findMany({
      where: { id: { in: uniqueItemIds }, deletedAt: null as any },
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
    });

    return updated.map((u) => this.mapFileRecord(u));
  }

  private async isDescendant(ancestorId: string, nodeId: string): Promise<boolean> {
    // True if `nodeId` is inside `ancestorId` subtree by following current parent pointers.
    const visited = new Set<string>();
    let current: string | null = nodeId;

    while (current) {
      if (current === ancestorId) return true;
      if (visited.has(current)) break; // Protect against corrupted circular data.
      visited.add(current);

      const currentNode = await this.prisma.knowledgeBaseFile.findUnique({
        where: { id: current },
        select: { parentId: true },
      });

      current = currentNode?.parentId ?? null;
    }

    return false;
  }

  private async collectDescendantIds(startId: string, workspaceId: string): Promise<string[]> {
    // Breadth-first traversal of the adjacency list to collect all descendants (including start).
    const ids = new Set<string>();
    const queue: string[] = [startId];
    let idx = 0;

    while (idx < queue.length) {
      const currentId = queue[idx++];
      if (ids.has(currentId)) continue;

      ids.add(currentId);

      const children = await this.prisma.knowledgeBaseFile.findMany({
        where: { workspaceId, parentId: currentId, deletedAt: null as any },
        select: { id: true },
      });

      for (const child of children) {
        if (!ids.has(child.id)) queue.push(child.id);
      }
    }

    return Array.from(ids);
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
