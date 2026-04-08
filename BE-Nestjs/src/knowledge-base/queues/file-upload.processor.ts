import { Logger } from '@nestjs/common';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { FILE_UPLOAD_QUEUE } from './file-upload.constants';
import { KnowledgeBaseService } from '../knowledge-base.service';

export interface FileUploadJobData {
  batchId: string;
  fileIndex: number;
  filePath: string;
  originalname: string;
  storedFilename: string;
  fileSize: number;
  mimeType: string;
  workspaceId: string;
  userId: string;
  parentId: string | null;
}

/**
 * Processes file upload jobs one at a time (concurrency: 1).
 * Files are already persisted to disk before being queued; this processor
 * only creates the database record for each file.
 */
@Processor(FILE_UPLOAD_QUEUE, { concurrency: 1 })
export class FileUploadProcessor extends WorkerHost {
  private readonly logger = new Logger(FileUploadProcessor.name);

  constructor(private readonly knowledgeBaseService: KnowledgeBaseService) {
    super();
  }

  async process(job: Job<FileUploadJobData>) {
    const { batchId, fileIndex, originalname, fileSize, workspaceId, userId, parentId,
            filePath, storedFilename, mimeType } = job.data;

    this.logger.log(
      `[batch:${batchId}] Processing file ${fileIndex + 1} — "${originalname}" ` +
      `(${fileSize} bytes) for workspace ${workspaceId}`,
    );

    try {
      const result = await this.knowledgeBaseService.createFileRecord({
        filePath,
        originalname,
        storedFilename,
        fileSize,
        mimeType,
        workspaceId,
        userId,
        parentId,
      });

      this.logger.log(
        `[batch:${batchId}] File ${fileIndex + 1} saved — id:${result.id} "${originalname}"`,
      );

      return result;
    } catch (err) {
      this.logger.error(
        `[batch:${batchId}] Failed to save file ${fileIndex + 1} "${originalname}": ${(err as Error).message}`,
        (err as Error).stack,
      );
      throw err; // rethrow so BullMQ marks the job as failed
    }
  }
}
