import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import axios from 'axios';
import { PrismaService } from '../../prisma/prisma.service';
import { AGENT_INGESTION_QUEUE } from './agent-ingestion.constants';

export interface AgentIngestionSourceFile {
  fileId: string;
  filename: string;
  mimeType: string;
  downloadUrl: string;
}

export interface AgentIngestionJobData {
  agentId: string;
  userId: string;
  workspaceId: string;
  files: AgentIngestionSourceFile[];
}

@Processor(AGENT_INGESTION_QUEUE, { concurrency: 1 })
export class AgentIngestionProcessor extends WorkerHost {
  private readonly logger = new Logger(AgentIngestionProcessor.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super();
  }

  async process(job: Job<AgentIngestionJobData>) {
    const { agentId, userId, workspaceId, files } = job.data;
    const aiServiceBaseUrl = this.configService.get<string>('AI_SERVICE_URL', 'http://ai-service:8001');
    const ingestionPath = this.configService.get<string>('AI_INGESTION_PATH', '/agents/{agentId}/ingest');
    const ingestionUrl = `${aiServiceBaseUrl}${ingestionPath.replace('{agentId}', agentId)}`;
    const backendToken = this.configService.get<string>('AI_INGESTION_BACKEND_TOKEN', '');
    const timeoutMs = this.configService.get<number>('AI_INGESTION_TIMEOUT_MS', 30000);

    const payload = {
      agentId,
      userId,
      workspaceId,
      files,
    };

    this.logger.log(
      `Starting ingestion for agent:${agentId} with ${files.length} file(s) via ${ingestionUrl}`,
    );

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };

      if (backendToken) headers['X-Ingestion-Token'] = backendToken;

      const requestConfigLog = {
        method: 'POST',
        url: ingestionUrl,
        timeoutMs,
        headers: {
          'Content-Type': headers['Content-Type'],
          'X-Ingestion-Token': headers['X-Ingestion-Token'] ? '***masked***' : '<not-set>',
        },
        payloadSummary: {
          agentId,
          userId,
          workspaceId,
          totalFiles: files.length,
          fileIds: files.map((f) => f.fileId),
        },
      };

      this.logger.log(
        `AI ingestion request config: ${JSON.stringify(requestConfigLog)}`,
      );

      await axios.post(ingestionUrl, payload, {
        headers,
        timeout: timeoutMs,
      });

      await (this.prisma as any).agent.update({
        where: { id: agentId },
        data: {
          status: 'running',
          isActive: true,
          queueJob: {
            update: {
              completedAt: new Date(),
            },
          },
        },
      });

      this.logger.log(`Ingestion accepted for agent:${agentId}`);
      return { success: true };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown ingestion error';

      this.logger.error(`Ingestion failed for agent:${agentId} - ${message}`);

      await (this.prisma as any).agent.update({
        where: { id: agentId },
        data: {
          status: 'error',
          queueJob: {
            update: {
              completedAt: new Date(),
            },
          },
        },
      });

      throw error;
    }
  }
}

