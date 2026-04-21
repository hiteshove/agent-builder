import { Injectable, NotFoundException, ForbiddenException, BadRequestException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service';
import { PermissionsService } from '../permissions/permissions.service';
import { 
  CreateAgentDto, 
  UpdateAgentDto, 
  QueryAgentDto,
  ExecuteAgentDto,
  QueryExecutionDto,
  RetryAgentCreationDto,
} from './dto/agent.dto';
import { CreateAgentTemplateDto, UpdateAgentTemplateDto } from './dto/agent-template.dto';
import { AGENT_INGESTION_JOB, AGENT_INGESTION_QUEUE } from './queues/agent-ingestion.constants';
import { AgentIngestionSourceFile } from './queues/agent-ingestion.processor';
import { AgentIngestionCallbackDto } from './dto/ingestion-callback.dto';

@Injectable()
export class AgentService {
  private readonly logger = new Logger(AgentService.name);

  constructor(
    private prisma: PrismaService,
    private permissionsService: PermissionsService,
    private configService: ConfigService,
    @InjectQueue(AGENT_INGESTION_QUEUE) private readonly agentIngestionQueue: Queue,
  ) {}

  private readonly FORMAT_TO_TYPE: Record<string, string> = {
    'Embedded Iframe': 'iframe',
    'Chat Widget': 'chat',
    'API': 'api',
  };

  private buildIngestionDownloadUrl(fileId: string, sourceUrl?: string | null) {
    if (sourceUrl && sourceUrl.trim().length > 0) {
      return sourceUrl;
    }

    const backendBaseUrl = this.configService.get<string>(
      'BACKEND_BASE_URL',
      `http://localhost:${this.configService.get<number>('PORT', 8000)}`,
    );
    const ingestionToken = this.configService.get<string>('AI_INGESTION_BACKEND_TOKEN', '');
    return `${backendBaseUrl}/knowledge-base/ingestion-download/${fileId}?token=${encodeURIComponent(
      ingestionToken,
    )}`;
  }

  /**
   * Creates a new agent from the 4-step workflow builder payload.
   * Persists the full workflowConfig, creates a linked AgentQueueJob with
   * estimated completion time, initialises an AgentMetaData, and associates
   * any supplied KnowledgeBaseFile IDs via the join table.
   *
   * @param createAgentDto - Validated payload containing workspaceId and workflowConfig
   * @param userId - ID of the authenticated user performing the creation
   * @returns Slim agent record including status, type, and queue typeConfig
   * @throws ForbiddenException if the user lacks AGENT_CREATE permission or workspace access
   */
  async create(createAgentDto: CreateAgentDto, userId: string) {
    const { workspaceId, workflowConfig } = createAgentDto;
    const { identity, knowledgeBase, output } = workflowConfig;

    const decision = await this.permissionsService.check({
      userId,
      permission: 'AGENT_CREATE' as any,
      scope: { type: 'workspace', workspaceId },
    });
    if (!decision.allowed) {
      throw new ForbiddenException('You do not have permission to create agents in this workspace');
    }

    const userWorkspace = await this.prisma.userWorkspace.findFirst({
      where: { workspaceId, userId },
    });
    if (!userWorkspace) {
      throw new ForbiddenException('You do not have access to this workspace');
    }

    const agentType = this.FORMAT_TO_TYPE[output?.format ?? ''] ?? 'chat';
    const estimatedQueueSeconds = 240;
    const estimatedCompletionAt = new Date(Date.now() + estimatedQueueSeconds * 1000);

    const agent = await (this.prisma as any).agent.create({
      data: {
        name: identity.name,
        description: identity.description,
        workspaceId,
        workflowConfig: workflowConfig as any,
        status: 'queued',
        type: agentType,
        role: identity.toneOfVoice,
        isActive: false,
        triggerType: 'MANUAL',
        actionType: 'RESPONSE',
        aiModel: 'gpt-3.5-turbo',
        queueJob: {
          create: {
            estimatedCompletionAt,
            estimatedQueueSeconds,
          },
        },
        typeConfig: {
          create: {
            sourcesType: knowledgeBase?.dataSource,
            sourcesDetail: knowledgeBase?.sourceUrl,
            webhookUrl: output?.webhookConfig,
          },
        },
      },
    });

    let ingestionFiles: AgentIngestionSourceFile[] = [];
    if (knowledgeBase?.files?.length) {
      await (this.prisma as any).agentKnowledgeBaseFile.createMany({
        data: knowledgeBase.files.map((fileId: string) => ({
          agentId: agent.id,
          knowledgeBaseFileId: fileId,
        })),
        skipDuplicates: true,
      });

      const kbFiles = await this.prisma.knowledgeBaseFile.findMany({
        where: {
          id: { in: knowledgeBase.files },
          workspaceId,
          deletedAt: null,
        },
        select: {
          id: true,
          filename: true,
          mimeType: true,
          sourceUrl: true,
        },
      });

      ingestionFiles = kbFiles.map((file) => ({
        fileId: file.id,
        filename: file.filename,
        mimeType: file.mimeType,
        downloadUrl: this.buildIngestionDownloadUrl(file.id, file.sourceUrl),
      }));
    }

    const shouldStartIngestion = ingestionFiles.length > 0;
    if (shouldStartIngestion) {
      await this.agentIngestionQueue.add(
        AGENT_INGESTION_JOB,
        {
          agentId: agent.id,
          userId,
          workspaceId,
          files: ingestionFiles,
        },
        {
          jobId: `agent_ingestion_${agent.id}`,
          attempts: 3,
          backoff: { type: 'exponential', delay: 5000 },
          removeOnComplete: { age: 600 },
          removeOnFail: { age: 3600 },
        },
      );
      this.logger.log(`Queued ingestion kickoff for agent:${agent.id}`);
    }

    return {
      id: agent.id,
      name: agent.name,
      description: agent.description,
      isActive: agent.isActive,
      status: agent.status,
      type: agent.type,
      createdAt: agent.createdAt,
      typeConfig: {
        estimatedCompletionAt,
        estimatedQueueSeconds,
      },
    };
  }

  async handleIngestionCallback(agentId: string, callback: AgentIngestionCallbackDto) {
    if (agentId !== callback.agentId) {
      throw new BadRequestException('Agent ID mismatch between path and body');
    }

    const existingAgent = await this.prisma.agent.findUnique({
      where: { id: agentId },
      select: { id: true },
    });
    if (!existingAgent) {
      throw new NotFoundException('Agent not found');
    }

    const normalizedAgentStatus: 'running' | 'error' | 'queued' = (() => {
      if (callback.status === 'failed') return 'error';
      if (callback.status === 'queued') return 'queued';
      if (callback.status === 'ready') return 'running';
      return 'queued'; // Keep "running" callbacks as in-progress, not completed.
    })();

    const now = new Date();
    const completedAt = callback.completedAt ? new Date(callback.completedAt) : now;
    const files = callback.files ?? [];
    const firstFileError = files.find((file) => file.error)?.error;
    const failureReason = callback.failureReason ?? callback.error ?? firstFileError;
    const statusMessage =
      callback.statusMessage ??
      (callback.status === 'failed'
        ? `Agent setup failed${failureReason ? `: ${failureReason}` : '.'}`
        : callback.status === 'ready'
          ? 'Agent setup completed successfully.'
          : `Ingestion status: ${callback.status}`);
    const totals = {
      totalFiles: callback.totalFiles ?? files.length,
      filesProcessed: callback.filesProcessed ?? files.length,
      totalChunks: callback.totalChunksIndexed ?? files.reduce((sum, f) => sum + (f.chunksIndexed ?? 0), 0),
    };

    const run = await this.prisma.$transaction(async (tx) => {
      const upsertedRun = await (tx as any).agentIngestionRun.upsert({
        where: {
          agentId_externalJobId: {
            agentId,
            externalJobId: callback.jobId,
          },
        },
        create: {
          agentId,
          externalJobId: callback.jobId,
          status: callback.status,
          workspaceId: callback.workspaceId,
          userId: callback.userId,
          totalFiles: totals.totalFiles,
          filesProcessed: totals.filesProcessed,
          totalChunks: totals.totalChunks,
          error: failureReason,
          completedAt: callback.status === 'ready' || callback.status === 'failed' ? completedAt : null,
        },
        update: {
          status: callback.status,
          workspaceId: callback.workspaceId,
          userId: callback.userId,
          totalFiles: totals.totalFiles,
          filesProcessed: totals.filesProcessed,
          totalChunks: totals.totalChunks,
          error: failureReason,
          completedAt: callback.status === 'ready' || callback.status === 'failed' ? completedAt : null,
        },
      });

      await (tx as any).agentIngestionFile.deleteMany({
        where: { ingestionRunId: upsertedRun.id },
      });

      if (files.length > 0) {
        await (tx as any).agentIngestionFile.createMany({
          data: files.map((file) => ({
            ingestionRunId: upsertedRun.id,
            fileId: file.fileId,
            filename: file.filename,
            mimeType: file.mimeType,
            fileUrlUsed: file.fileUrlUsed,
            status: file.status ?? (callback.status === 'failed' ? 'failed' : 'completed'),
            chunksIndexed: file.chunksIndexed ?? 0,
            error: file.error,
          })),
        });
      }

      const metadataPatch = callback.agentMetaDataPatch ?? {};
      const metaPatchWithStatusMessage =
        callback.status === 'failed'
          ? {
              ...metadataPatch,
              description: metadataPatch.description ?? statusMessage,
            }
          : metadataPatch;
      const hasMetaPatch = Object.keys(metaPatchWithStatusMessage).length > 0;
      if (hasMetaPatch) {
        const existingMeta = await (tx as any).agentMetaData.findUnique({
          where: { agentId },
          select: { id: true },
        });

        if (existingMeta) {
          await (tx as any).agentMetaData.update({
            where: { agentId },
            data: metaPatchWithStatusMessage,
          });
        } else {
          await (tx as any).agentMetaData.create({
            data: {
              agentId,
              ...metaPatchWithStatusMessage,
            },
          });
        }
      }

      await (tx as any).agent.update({
        where: { id: agentId },
        data: {
          status: normalizedAgentStatus,
          isActive: callback.status === 'ready' ? true : undefined,
          queueJob: {
            upsert: {
              update: { completedAt },
              create: { completedAt },
            },
          },
        },
      });

      return upsertedRun;
    });

    try {
      const kickoffJob = await this.agentIngestionQueue.getJob(`agent_ingestion_${agentId}`);
      if (kickoffJob) {
        await kickoffJob.remove();
      }
    } catch (error) {
      this.logger.warn(
        `Unable to cleanup kickoff queue job for agent:${agentId} - ${
          error instanceof Error ? error.message : 'unknown'
        }`,
      );
    }

    this.logger.log(
      `Processed AI ingestion callback for agent:${agentId} externalJob:${callback.jobId} status:${callback.status}`,
    );

    return {
      success: true,
      agentId,
      ingestionRunId: run.id,
      externalJobId: callback.jobId,
      status: callback.status,
      statusMessage,
      failureReason,
    };
  }

  async retryCreation(id: string, userId: string, retryDto?: RetryAgentCreationDto) {
    const agent = await this.prisma.agent.findUnique({
      where: { id },
      select: { id: true, workspaceId: true, status: true, name: true, workflowConfig: true },
    });
    if (!agent) throw new NotFoundException('Agent not found');

    const decision = await this.permissionsService.check({
      userId,
      permission: 'AGENT_EDIT' as any,
      scope: { type: 'workspace', workspaceId: agent.workspaceId },
    });
    if (!decision.allowed) {
      throw new ForbiddenException('You do not have permission to retry this agent');
    }

    if (agent.status !== 'error') {
      throw new BadRequestException('Retry is only available for failed agents');
    }

    const requestedFileIds = retryDto?.fileIds?.filter(Boolean) ?? [];
    const hasRequestedFileIds = requestedFileIds.length > 0;
    let fileIds: string[] = [];

    if (hasRequestedFileIds) {
      fileIds = [...new Set(requestedFileIds)];
    } else {
      const linkedFiles = await (this.prisma as any).agentKnowledgeBaseFile.findMany({
        where: { agentId: id },
        select: { knowledgeBaseFileId: true },
      });
      if (!linkedFiles.length) {
        throw new BadRequestException('No knowledge base files linked to this agent');
      }
      fileIds = linkedFiles.map((file) => file.knowledgeBaseFileId);
    }

    const kbFiles = await this.prisma.knowledgeBaseFile.findMany({
      where: {
        id: { in: fileIds },
        workspaceId: agent.workspaceId,
        deletedAt: null,
      },
      select: {
        id: true,
        filename: true,
        mimeType: true,
        sourceUrl: true,
      },
    });

    if (!kbFiles.length) {
      throw new BadRequestException('Linked knowledge base files are no longer available');
    }
    if (kbFiles.length !== fileIds.length) {
      throw new BadRequestException('Some selected knowledge base files are not available');
    }

    const ingestionFiles: AgentIngestionSourceFile[] = kbFiles.map((file) => ({
      fileId: file.id,
      filename: file.filename,
      mimeType: file.mimeType,
      downloadUrl: this.buildIngestionDownloadUrl(file.id, file.sourceUrl),
    }));

    const estimatedQueueSeconds = 240;
    const estimatedCompletionAt = new Date(Date.now() + estimatedQueueSeconds * 1000);

    if (hasRequestedFileIds) {
      await (this.prisma as any).agentKnowledgeBaseFile.deleteMany({
        where: { agentId: id },
      });
      await (this.prisma as any).agentKnowledgeBaseFile.createMany({
        data: fileIds.map((knowledgeBaseFileId) => ({
          agentId: id,
          knowledgeBaseFileId,
        })),
        skipDuplicates: true,
      });
    }

    const existingWorkflowConfig = (agent.workflowConfig as any) ?? {};
    const workflowConfigWithUpdatedFiles = hasRequestedFileIds
      ? {
          ...existingWorkflowConfig,
          knowledgeBase: {
            ...(existingWorkflowConfig.knowledgeBase ?? {}),
            files: fileIds,
          },
        }
      : undefined;

    await (this.prisma as any).agent.update({
      where: { id },
      data: {
        status: 'queued',
        isActive: false,
        ...(workflowConfigWithUpdatedFiles ? { workflowConfig: workflowConfigWithUpdatedFiles } : {}),
        queueJob: {
          upsert: {
            create: {
              estimatedCompletionAt,
              estimatedQueueSeconds,
              completedAt: null,
            },
            update: {
              estimatedCompletionAt,
              estimatedQueueSeconds,
              completedAt: null,
            },
          },
        },
      },
    });

    await this.agentIngestionQueue.add(
      AGENT_INGESTION_JOB,
      {
        agentId: id,
        userId,
        workspaceId: agent.workspaceId,
        files: ingestionFiles,
      },
      {
        jobId: `agent_ingestion_retry_${id}_${Date.now()}`,
        attempts: 3,
        backoff: { type: 'exponential', delay: 5000 },
        removeOnComplete: { age: 600 },
        removeOnFail: { age: 3600 },
      },
    );

    this.logger.log(`Retry queued for failed agent:${id} (${agent.name})`);

    return {
      success: true,
      id,
      status: 'queued',
      typeConfig: {
        estimatedCompletionAt,
        estimatedQueueSeconds,
      },
    };
  }

  /**
   * Returns the full dashboard payload for a workspace: system-level stats and
   * the agent list. Queued agents include a `typeConfig` block with ETA fields.
   *
   * @param userId - ID of the authenticated user; used to scope workspace access
   * @param queryAgentDto - Optional filters: workspaceId, isActive
   * @returns Object with `stats` (totalAgents, activeTasks, storageUsedMb) and
   *          `agents` array shaped for direct dashboard rendering
   */
  async findAll(userId: string, queryAgentDto?: QueryAgentDto) {
    const whereClause: any = {
      deletedAt: null,
      workspace: {
        users: { some: { userId } },
      },
    };

    if (queryAgentDto?.workspaceId) {
      whereClause.workspaceId = queryAgentDto.workspaceId;
    }
    if (queryAgentDto?.isActive !== undefined) {
      whereClause.isActive = queryAgentDto.isActive;
    }

    const [agents, totalExecutions, kbFiles] = await Promise.all([
      (this.prisma as any).agent.findMany({
        where: whereClause,
        include: {
          queueJob: true,
          typeConfig: true,
          _count: { select: { executions: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.workflowExecution.count({
        where: queryAgentDto?.workspaceId
          ? { agent: { workspaceId: queryAgentDto.workspaceId } }
          : {},
      }),
      queryAgentDto?.workspaceId
        ? this.prisma.knowledgeBaseFile.findMany({
            where: { workspaceId: queryAgentDto.workspaceId, deletedAt: null },
            select: { fileSize: true },
          })
        : Promise.resolve([] as { fileSize: number }[]),
    ]);

    const storageBytes = (kbFiles as { fileSize: number }[]).reduce(
      (sum, f) => sum + f.fileSize,
      0,
    );

    return {
      stats: {
        totalAgents: agents.length,
        activeTasks: totalExecutions,
        storageUsedMb: Math.round(storageBytes / (1024 * 1024)),
      },
      agents: agents.map((agent: any) => {
        const base = {
          id: agent.id,
          name: agent.name,
          description:
            agent.status === 'error'
              ? agent.typeConfig?.description ||
                'Agent setup failed. Check file access and AI service logs, then retry.'
              : agent.description,
          type: agent.type,
          role: agent.role,
          workspaceId: agent.workspaceId,
          isActive: agent.isActive,
          status: agent.status,
          executionCount: agent._count.executions,
          createdAt: agent.createdAt,
          updatedAt: agent.updatedAt,
          workflowConfig: agent.workflowConfig,
          typeConfig: {
            sourcesType: agent.typeConfig?.sourcesType,
            sourcesDetail: agent.typeConfig?.sourcesDetail,
            title: agent.typeConfig?.title,
            description: agent.typeConfig?.description,
            tags: agent.typeConfig?.tags ?? [],
          },
        };
        if (agent.status === 'queued' && agent.queueJob) {
          return {
            ...base,
            typeConfig: {
              ...(base.typeConfig ?? {}),
              estimatedCompletionAt: agent.queueJob.estimatedCompletionAt,
              estimatedQueueSeconds: agent.queueJob.estimatedQueueSeconds,
            },
          };
        }
        return base;
      }),
    };
  }

  /**
   * Returns the dashboard payload scoped to a single workspace.
   * Delegates to `findAll` after verifying the caller holds AGENT_VIEW permission.
   *
   * @param workspaceId - UUID of the target workspace
   * @param userId - ID of the authenticated user
   * @returns Same shape as `findAll` but always filtered to the given workspace
   * @throws ForbiddenException if the user lacks AGENT_VIEW permission
   */
  async findByWorkspace(workspaceId: string, userId: string) {
    const decision = await this.permissionsService.check({
      userId,
      permission: 'AGENT_VIEW' as any,
      scope: { type: 'workspace', workspaceId },
    });
    if (!decision.allowed) {
      throw new ForbiddenException('You do not have permission to view agents in this workspace');
    }
    return this.findAll(userId, { workspaceId });
  }

  /**
   * Returns full details for a single agent shaped for its specific view UI.
   * Response structure varies by `type` (e.g. iframe agents include `iframeUrl`).
   * Queued agents additionally receive queue ETA fields inside `typeConfig`.
   *
   * @param id - UUID of the agent to retrieve
   * @param userId - ID of the authenticated user
   * @returns Type-specific agent object including `typeConfig` and optional `iframeUrl`
   * @throws NotFoundException if the agent does not exist or is soft-deleted
   * @throws ForbiddenException if the user lacks AGENT_VIEW permission
   */
  async findOne(id: string, userId: string) {
    const agentForScope = await this.prisma.agent.findUnique({
      where: { id },
      select: { workspaceId: true },
    });
    if (!agentForScope) throw new NotFoundException('Agent not found');

    const decision = await this.permissionsService.check({
      userId,
      permission: 'AGENT_VIEW' as any,
      scope: { type: 'workspace', workspaceId: agentForScope.workspaceId },
    });
    if (!decision.allowed) {
      throw new ForbiddenException('You do not have permission to view this agent');
    }

    const agent = await (this.prisma as any).agent.findFirst({
      where: {
        id,
        deletedAt: null,
        workspace: { users: { some: { userId } } },
      },
      include: {
        typeConfig: true,
        queueJob: true,
        _count: { select: { executions: true } },
      },
    });
    if (!agent) throw new NotFoundException('Agent not found');

    const response: any = {
      id: agent.id,
      name: agent.name,
      description: agent.description,
      isActive: agent.isActive,
      status: agent.status,
      type: agent.type,
      createdAt: agent.createdAt,
      updatedAt: agent.updatedAt,
      workflowConfig: agent.workflowConfig,
    };

    if (agent.typeConfig) {
      response.iframeUrl = agent.typeConfig.iframeUrl;
      response.typeConfig = {
        sourcesType: agent.typeConfig.sourcesType,
        sourcesDetail: agent.typeConfig.sourcesDetail,
        title: agent.typeConfig.title,
        description: agent.typeConfig.description,
        tags: agent.typeConfig.tags ?? [],
      };
    }

    if (agent.status === 'queued' && agent.queueJob) {
      response.typeConfig = {
        ...(response.typeConfig ?? {}),
        estimatedCompletionAt: agent.queueJob.estimatedCompletionAt,
        estimatedQueueSeconds: agent.queueJob.estimatedQueueSeconds,
      };
    }

    return response;
  }

  /**
   * Updates basic agent fields and/or toggles the active state.
   * When `isActive` is toggled, `status` is automatically synchronised:
   * `true` → `running`, `false` → `stopped`.
   *
   * @param id - UUID of the agent to update
   * @param updateAgentDto - Partial payload: name, description, isActive
   * @param userId - ID of the authenticated user
   * @returns `{ success: true, agent: { id, isActive, status, name } }`
   * @throws NotFoundException if the agent does not exist
   * @throws ForbiddenException if the user lacks AGENT_EDIT permission
   */
  async update(id: string, updateAgentDto: UpdateAgentDto, userId: string) {
    const agentForScope = await this.prisma.agent.findUnique({
      where: { id },
      select: { workspaceId: true },
    });
    if (!agentForScope) throw new NotFoundException('Agent not found');

    const decision = await this.permissionsService.check({
      userId,
      permission: 'AGENT_EDIT' as any,
      scope: { type: 'workspace', workspaceId: agentForScope.workspaceId },
    });
    if (!decision.allowed) {
      throw new ForbiddenException('You do not have permission to edit this agent');
    }

    const existing = await this.prisma.agent.findFirst({
      where: { id, workspace: { users: { some: { userId } } } },
    });
    if (!existing) throw new NotFoundException('Agent not found');

    const workflowConfig = updateAgentDto.workflowConfig as any;
    const updateData: any = {};

    if (updateAgentDto.name !== undefined) {
      updateData.name = updateAgentDto.name;
    } else if (workflowConfig?.identity?.name !== undefined) {
      updateData.name = workflowConfig.identity.name;
    }

    if (updateAgentDto.description !== undefined) {
      updateData.description = updateAgentDto.description;
    } else if (workflowConfig?.identity?.description !== undefined) {
      updateData.description = workflowConfig.identity.description;
    }

    if (workflowConfig) {
      updateData.workflowConfig = workflowConfig;
      updateData.role = workflowConfig?.identity?.toneOfVoice;
      updateData.syncFrequency = workflowConfig?.knowledgeBase?.syncFrequency;
      updateData.type = this.FORMAT_TO_TYPE[workflowConfig?.output?.format ?? ''] ?? existing.type ?? 'chat';
    }

    if (updateAgentDto.isActive !== undefined) {
      updateData.isActive = updateAgentDto.isActive;
      updateData.status = updateAgentDto.isActive ? 'running' : 'stopped';
    }

    const files = Array.isArray(workflowConfig?.knowledgeBase?.files)
      ? [...new Set((workflowConfig.knowledgeBase.files as string[]).filter(Boolean))]
      : undefined;
    const shouldReingestFiles = files !== undefined;
    const estimatedQueueSeconds = 240;
    const estimatedCompletionAt = new Date(Date.now() + estimatedQueueSeconds * 1000);

    const updatedAgent = await this.prisma.$transaction(async (tx) => {
      if (workflowConfig) {
        await (tx as any).agentMetaData.upsert({
          where: { agentId: id },
          create: {
            agentId: id,
            sourcesType: workflowConfig?.knowledgeBase?.dataSource,
            sourcesDetail: workflowConfig?.knowledgeBase?.sourceUrl,
            webhookUrl: workflowConfig?.output?.webhookConfig,
          },
          update: {
            sourcesType: workflowConfig?.knowledgeBase?.dataSource,
            sourcesDetail: workflowConfig?.knowledgeBase?.sourceUrl,
            webhookUrl: workflowConfig?.output?.webhookConfig,
          },
        });
      }

      if (files !== undefined) {
        if (files.length > 0) {
          const validFiles = await tx.knowledgeBaseFile.findMany({
            where: {
              id: { in: files },
              workspaceId: agentForScope.workspaceId,
              deletedAt: null,
            },
            select: { id: true },
          });
          if (validFiles.length !== files.length) {
            throw new BadRequestException('Some selected knowledge base files are not available');
          }
        }

        await (tx as any).agentKnowledgeBaseFile.deleteMany({
          where: { agentId: id },
        });

        if (files.length > 0) {
          await (tx as any).agentKnowledgeBaseFile.createMany({
            data: files.map((knowledgeBaseFileId) => ({
              agentId: id,
              knowledgeBaseFileId,
            })),
            skipDuplicates: true,
          });
        }
      }

      // If file selection changed, re-queue ingestion so embeddings are rebuilt from latest files.
      if (shouldReingestFiles && files.length > 0) {
        updateData.status = 'queued';
        updateData.isActive = false;
        updateData.queueJob = {
          upsert: {
            create: {
              estimatedCompletionAt,
              estimatedQueueSeconds,
              completedAt: null,
            },
            update: {
              estimatedCompletionAt,
              estimatedQueueSeconds,
              completedAt: null,
            },
          },
        };
      }

      return (tx as any).agent.update({
        where: { id },
        data: updateData,
        include: {
          typeConfig: true,
          queueJob: true,
        },
      });
    });

    if (shouldReingestFiles && files.length > 0) {
      const kbFiles = await this.prisma.knowledgeBaseFile.findMany({
        where: {
          id: { in: files },
          workspaceId: agentForScope.workspaceId,
          deletedAt: null,
        },
        select: {
          id: true,
          filename: true,
          mimeType: true,
          sourceUrl: true,
        },
      });

      const ingestionFiles: AgentIngestionSourceFile[] = kbFiles.map((file) => ({
        fileId: file.id,
        filename: file.filename,
        mimeType: file.mimeType,
        downloadUrl: this.buildIngestionDownloadUrl(file.id, file.sourceUrl),
      }));

      await this.agentIngestionQueue.add(
        AGENT_INGESTION_JOB,
        {
          agentId: id,
          userId,
          workspaceId: agentForScope.workspaceId,
          files: ingestionFiles,
        },
        {
          jobId: `agent_ingestion_update_${id}_${Date.now()}`,
          attempts: 3,
          backoff: { type: 'exponential', delay: 5000 },
          removeOnComplete: { age: 600 },
          removeOnFail: { age: 3600 },
        },
      );
    }

    return {
      success: true,
      agent: {
        id: updatedAgent.id,
        name: updatedAgent.name,
        description: updatedAgent.description,
        isActive: updatedAgent.isActive,
        status: updatedAgent.status,
        type: updatedAgent.type,
        role: updatedAgent.role,
        syncFrequency: updatedAgent.syncFrequency,
        workflowConfig: updatedAgent.workflowConfig,
        typeConfig: updatedAgent.typeConfig
          ? {
              sourcesType: updatedAgent.typeConfig.sourcesType,
              sourcesDetail: updatedAgent.typeConfig.sourcesDetail,
              webhookUrl: updatedAgent.typeConfig.webhookUrl,
              title: updatedAgent.typeConfig.title,
              description: updatedAgent.typeConfig.description,
              tags: updatedAgent.typeConfig.tags ?? [],
            }
          : undefined,
        createdAt: updatedAgent.createdAt,
        updatedAt: updatedAgent.updatedAt,
      },
    };
  }

  /**
   * Soft-deletes an agent and all cascade-deleted nested entities
   * (AgentQueueJob, AgentMetaData, AgentKnowledgeBaseFile, executions).
   * Caller must hold the `admin` or `owner` workspace role in addition to
   * the AGENT_DELETE permission.
   *
   * @param id - UUID of the agent to delete
   * @param userId - ID of the authenticated user
   * @returns `{ success: true }`
   * @throws NotFoundException if the agent does not exist
   * @throws ForbiddenException if the user lacks AGENT_DELETE permission or the required role
   */
  async remove(id: string, userId: string) {
    const agent = await this.prisma.agent.findUnique({
      where: { id },
      select: { workspaceId: true },
    });
    if (!agent) throw new NotFoundException('Agent not found');

    const decision = await this.permissionsService.check({
      userId,
      permission: 'AGENT_DELETE' as any,
      scope: { type: 'workspace', workspaceId: agent.workspaceId },
    });
    if (!decision.allowed) {
      throw new ForbiddenException('You do not have permission to delete this agent');
    }

    const userWorkspace = await this.prisma.userWorkspace.findFirst({
      where: {
        workspaceId: agent.workspaceId,
        userId,
        role: { in: ['admin', 'owner'] },
      },
    });
    if (!userWorkspace) {
      throw new ForbiddenException('You do not have permission to delete this agent');
    }

    await this.prisma.softDelete('agent', { id });

    return { success: true };
  }

  /**
   * Executes an agent synchronously: records a WorkflowExecution, calls the AI
   * processor, then finalises the execution record with the result or error.
   * The agent must be active (`isActive: true`) to accept execution requests.
   *
   * @param id - UUID of the agent to execute
   * @param executeAgentDto - Payload containing the user `input` string
   * @param userId - ID of the authenticated user
   * @returns Execution summary: executionId, status, input, output, timestamps
   * @throws NotFoundException if the agent does not exist
   * @throws ForbiddenException if the user lacks AGENT_VIEW permission
   * @throws BadRequestException if the agent is inactive
   */
  async execute(id: string, executeAgentDto: ExecuteAgentDto, userId: string) {
    const agentForScope = await this.prisma.agent.findUnique({
      where: { id },
      select: { workspaceId: true, isActive: true, processPrompt: true },
    });
    if (!agentForScope) {
      throw new NotFoundException('Agent not found');
    }

    const decision = await this.permissionsService.check({
      userId,
      permission: 'AGENT_VIEW' as any,
      scope: { type: 'workspace', workspaceId: agentForScope.workspaceId },
    });
    if (!decision.allowed) {
      throw new ForbiddenException('You do not have permission to execute this agent');
    }

    const agent = await this.prisma.agent.findFirst({
      where: {
        id,
        workspace: {
          users: {
            some: {
              userId,
            },
          },
        },
      },
    });

    if (!agent) {
      throw new NotFoundException('Agent not found');
    }

    if (!agent.isActive) {
      throw new BadRequestException('Agent is not active');
    }

    // Create execution record
    const execution = await this.prisma.workflowExecution.create({
      data: {
        agentId: id,
        inputData: executeAgentDto.input,
        status: 'running',
      },
    });

    try {
      // Simple AI processing (mock for MVP - replace with actual AI API call)
      const result = await this.processWithAI(
        executeAgentDto.input,
        agent.processPrompt || 'You are a helpful assistant.',
      );

      // Update execution with results
      await this.prisma.workflowExecution.update({
        where: { id: execution.id },
        data: {
          status: 'completed',
          outputData: result,
          completedAt: new Date(),
        },
      });

      return {
        executionId: execution.id,
        status: 'completed',
        input: executeAgentDto.input,
        output: result,
        startedAt: execution.startedAt,
        completedAt: new Date(),
      };

    } catch (error) {
      // Update execution with error
      await this.prisma.workflowExecution.update({
        where: { id: execution.id },
        data: {
          status: 'failed',
          errorMessage: error.message,
          completedAt: new Date(),
        },
      });

      throw error;
    }
  }

  /**
   * Returns the 50 most recent WorkflowExecution records for a given agent,
   * optionally filtered by execution status.
   *
   * @param agentId - UUID of the agent whose executions to retrieve
   * @param userId - ID of the authenticated user
   * @param queryDto - Optional filter: status (running | completed | failed | cancelled)
   * @returns Array of execution records ordered by startedAt descending
   * @throws NotFoundException if the agent does not exist
   * @throws ForbiddenException if the user lacks AGENT_VIEW permission
   */
  async getExecutions(agentId: string, userId: string, queryDto?: QueryExecutionDto) {
    const agentForScope = await this.prisma.agent.findUnique({
      where: { id: agentId },
      select: { workspaceId: true },
    });
    if (!agentForScope) {
      throw new NotFoundException('Agent not found');
    }

    const decision = await this.permissionsService.check({
      userId,
      permission: 'AGENT_VIEW' as any,
      scope: { type: 'workspace', workspaceId: agentForScope.workspaceId },
    });
    if (!decision.allowed) {
      throw new ForbiddenException('You do not have permission to view executions for this agent');
    }

    const agent = await this.prisma.agent.findFirst({
      where: {
        id: agentId,
        workspace: {
          users: {
            some: {
              userId,
            },
          },
        },
      },
    });

    if (!agent) {
      throw new NotFoundException('Agent not found');
    }

    const whereClause: any = { agentId };
    if (queryDto?.status) {
      whereClause.status = queryDto.status;
    }

    const executions = await this.prisma.workflowExecution.findMany({
      where: whereClause,
      orderBy: { startedAt: 'desc' },
      take: 50,
      select: {
        id: true,
        inputData: true,
        outputData: true,
        status: true,
        startedAt: true,
        completedAt: true,
        errorMessage: true,
      },
    });

    return executions;
  }

  /**
   * Returns all non-deleted AgentTemplate records ordered alphabetically by title.
   *
   * @returns Array of AgentTemplate records
   */
  async findAllTemplates() {
    return (this.prisma as any).agentTemplate.findMany({
      orderBy: { title: 'asc' },
    });
  }

  /**
   * Returns a single AgentTemplate by its UUID.
   *
   * @param id - UUID of the template
   * @returns The matching AgentTemplate record
   * @throws NotFoundException if no template exists with the given id
   */
  async findTemplateById(id: string) {
    const template = await (this.prisma as any).agentTemplate.findUnique({
      where: { id },
    });

    if (!template) {
      throw new NotFoundException('Agent template not found');
    }

    return template;
  }

  /**
   * Creates a new AgentTemplate.
   *
   * @param dto - Template data: title, icon, iconBackgroundColor, prompt
   * @returns The newly created AgentTemplate record
   */
  async createTemplate(dto: CreateAgentTemplateDto) {
    return (this.prisma as any).agentTemplate.create({
      data: {
        title: dto.title.trim(),
        icon: dto.icon.trim(),
        iconBackgroundColor: dto.iconBackgroundColor.trim(),
        prompt: dto.prompt.trim(),
      },
    });
  }

  /**
   * Partially updates an existing AgentTemplate. Only supplied fields are changed.
   *
   * @param id - UUID of the template to update
   * @param dto - Partial template data: title, icon, iconBackgroundColor, prompt
   * @returns The updated AgentTemplate record
   * @throws NotFoundException if no template exists with the given id
   */
  async updateTemplate(id: string, dto: UpdateAgentTemplateDto) {
    const existing = await (this.prisma as any).agentTemplate.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Agent template not found');
    }

    const data: Record<string, string> = {};
    if (dto.title !== undefined) data.title = dto.title.trim();
    if (dto.icon !== undefined) data.icon = dto.icon.trim();
    if (dto.iconBackgroundColor !== undefined) data.iconBackgroundColor = dto.iconBackgroundColor.trim();
    if (dto.prompt !== undefined) data.prompt = dto.prompt.trim();

    return (this.prisma as any).agentTemplate.update({
      where: { id },
      data,
    });
  }

  /**
   * Soft-deletes an AgentTemplate by setting its `deletedAt` timestamp.
   *
   * @param id - UUID of the template to delete
   * @returns `{ message: 'Agent template deleted successfully' }`
   * @throws NotFoundException if no template exists with the given id
   */
  async deleteTemplate(id: string) {
    const existing = await (this.prisma as any).agentTemplate.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Agent template not found');
    }

    await this.prisma.softDelete('agentTemplate', { id });

    return { message: 'Agent template deleted successfully' };
  }

  /**
   * Generates agent analytics retrieving real counts from ChatSessions and
   * ChatMessages for total queries and sessions, while augmenting MVP mock models
   * for timing metrics and top queries until those tables exist.
   */
  async getAnalytics(agentId: string, userId: string, period: string) {
    const agent = await this.prisma.agent.findFirst({
      where: { id: agentId, workspace: { users: { some: { userId } } } },
      select: { id: true }
    });
    if (!agent) {
      throw new NotFoundException('Agent not found or access denied');
    }

    const totalSessions = await this.prisma.chatSession.count({
      where: { agentId }
    });

    const totalQueries = await this.prisma.chatMessage.count({
      where: { session: { agentId }, role: 'user' }
    });

    const avgQueriesPerSession = totalSessions > 0 ? totalQueries / totalSessions : 0;
    const totalCostUsd = totalQueries * 0.05;

    // Real daily breakdown calculation
    const days = period === '7d' ? 7 : period === '90d' ? 90 : 30;
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    const recentMessages = await this.prisma.chatMessage.findMany({
      where: { 
        session: { agentId }, 
        role: 'user',
        timestamp: { gte: cutoffDate }
      },
      select: { timestamp: true }
    });

    const breakdownMap: Record<string, number> = {};
    recentMessages.forEach(msg => {
      const dateStr = msg.timestamp.toISOString().slice(0, 10);
      breakdownMap[dateStr] = (breakdownMap[dateStr] || 0) + 1;
    });

    const dailyBreakdown = Array.from({ length: days }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (days - 1 - i));
      const dateStr = d.toISOString().slice(0, 10);
      const q = breakdownMap[dateStr] || 0;
      
      // Preserve minimal mock for timing variables since they aren't stored in DB directly yet.
      return {
        date: dateStr,
        queries: q,
        resolved: q, // Mapping accurately to what exists
        avgResponseMs: q > 0 ? 1100 + Math.round(Math.random() * 200) : 0,
      };
    });

    // Real top queries aggregation
    const rawTopQueries = await this.prisma.chatMessage.groupBy({
      by: ['response'],
      where: { session: { agentId }, role: 'user' },
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
      take: 5
    });

    const topQueries = rawTopQueries.map((tq) => ({
      query: tq.response,
      count: tq._count.id,
    }));

    // Mock unresolved queries (5% on average for mockup)
    const unresolvedQueries = Math.floor(totalQueries * 0.05);
    const resolvedQueries = totalQueries - unresolvedQueries;
    const resolutionRatePercent = totalQueries > 0 ? Math.round((resolvedQueries / totalQueries) * 100 * 10) / 10 : 0;

    return {
      agentId,
      period,
      generatedAt: new Date().toISOString(),
      totalQueries,
      resolvedQueries,
      unresolvedQueries,
      resolutionRatePercent,
      totalSessions,
      uniqueUsers: totalSessions,
      avgQueriesPerSession: Math.round(avgQueriesPerSession * 10) / 10,
      avgSessionTimeMs: 145000, // Roughly ~2m 25s mock
      avgResponseMs: 1240,
      p95ResponseMs: 2800,
      accuracyPercent: 93,
      positiveFeedback: Math.round(totalQueries * 0.09),
      negativeFeedback: Math.round(totalQueries * 0.008),
      feedbackCount: Math.round(totalQueries * 0.1),
      totalCostUsd,
      costPerQueryUsd: 0.05,
      monthlySpendUsd: totalCostUsd,
      budgetUsd: 50.00,
      topQueries,
      dailyBreakdown,
    };
  }

  /**
   * Sends user input to the AI model using the agent's system prompt.
   * Currently returns a mock response; replace with a real OpenAI API call
   * before going to production.
   *
   * @param input - The raw user message to process
   * @param prompt - The agent's system prompt that frames the AI behaviour
   * @returns The AI-generated response string
   */
  private async processWithAI(input: string, prompt: string): Promise<string> {
    // Mock AI processing for MVP
    // In production, integrate with OpenAI API:
    // const response = await openai.chat.completions.create({
    //   model: "gpt-3.5-turbo",
    //   messages: [
    //     { role: "system", content: prompt },
    //     { role: "user", content: input }
    //   ]
    // });
    // return response.choices[0].message.content;

    return `AI Response (Mock): Based on your prompt "${prompt.substring(0, 50)}...", I processed: "${input}"`;
  }
}
