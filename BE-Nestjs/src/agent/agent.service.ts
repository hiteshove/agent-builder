import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PermissionsService } from '../permissions/permissions.service';
import { 
  CreateAgentDto, 
  UpdateAgentDto, 
  QueryAgentDto,
  ExecuteAgentDto,
  QueryExecutionDto
} from './dto/agent.dto';
import { CreateAgentTemplateDto, UpdateAgentTemplateDto } from './dto/agent-template.dto';

@Injectable()
export class AgentService {
  constructor(
    private prisma: PrismaService,
    private permissionsService: PermissionsService,
  ) {}

  /**
   * Create a new agent
   */
  async create(createAgentDto: CreateAgentDto, userId: string) {
    const decision = await this.permissionsService.check({
      userId,
      permission: 'AGENT_CREATE' as any,
      scope: { type: 'workspace', workspaceId: createAgentDto.workspaceId },
    });
    if (!decision.allowed) {
      throw new ForbiddenException('You do not have permission to create agents in this workspace');
    }

    // Verify user has access to workspace
    const userWorkspace = await this.prisma.userWorkspace.findFirst({
      where: {
        workspaceId: createAgentDto.workspaceId,
        userId,
      },
    });

    if (!userWorkspace) {
      throw new ForbiddenException('You do not have access to this workspace');
    }

    const agent = await this.prisma.agent.create({
      data: {
        name: createAgentDto.name,
        description: createAgentDto.description,
        workspaceId: createAgentDto.workspaceId,
        processPrompt: createAgentDto.prompt,
        // Set default values for fields we're not using in MVP
        triggerType: 'MANUAL',
        actionType: 'RESPONSE',
        aiModel: 'gpt-3.5-turbo',
      },
      include: {
        workspace: {
          select: {
            id: true,
            name: true,
          },
        },
        _count: {
          select: {
            executions: true,
          },
        },
      },
    });

    return {
      id: agent.id,
      name: agent.name,
      description: agent.description,
      prompt: agent.processPrompt,
      workspaceId: agent.workspaceId,
      isActive: agent.isActive,
      createdAt: agent.createdAt,
      updatedAt: agent.updatedAt,
      workspace: agent.workspace,
      executionCount: agent._count.executions,
    };
  }

  /**
   * Get all agents with optional filters
   */
  async findAll(userId: string, queryAgentDto?: QueryAgentDto) {
    const whereClause: any = {
      workspace: {
        users: {
          some: {
            userId,
          },
        },
      },
    };

    if (queryAgentDto?.workspaceId) {
      whereClause.workspaceId = queryAgentDto.workspaceId;
    }

    if (queryAgentDto?.isActive !== undefined) {
      whereClause.isActive = queryAgentDto.isActive;
    }

    const agents = await this.prisma.agent.findMany({
      where: whereClause,
      include: {
        workspace: {
          select: {
            id: true,
            name: true,
          },
        },
        _count: {
          select: {
            executions: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return agents.map(agent => ({
      id: agent.id,
      name: agent.name,
      description: agent.description,
      prompt: agent.processPrompt,
      workspaceId: agent.workspaceId,
      isActive: agent.isActive,
      createdAt: agent.createdAt,
      updatedAt: agent.updatedAt,
      workspace: agent.workspace,
      executionCount: agent._count.executions,
    }));
  }

  /**
   * Get agents by workspace ID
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

    // Verify user has access to workspace
    const userWorkspace = await this.prisma.userWorkspace.findFirst({
      where: {
        workspaceId,
        userId,
      },
    });

    if (!userWorkspace) {
      throw new ForbiddenException('You do not have access to this workspace');
    }

    const agents = await this.prisma.agent.findMany({
      where: {
        workspaceId,
      },
      include: {
        workspace: {
          select: {
            id: true,
            name: true,
          },
        },
        _count: {
          select: {
            executions: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return agents.map(agent => ({
      id: agent.id,
      name: agent.name,
      description: agent.description,
      prompt: agent.processPrompt,
      workspaceId: agent.workspaceId,
      isActive: agent.isActive,
      createdAt: agent.createdAt,
      updatedAt: agent.updatedAt,
      workspace: agent.workspace,
      executionCount: agent._count.executions,
    }));
  }

  /**
   * Get a single agent by ID
   */
  async findOne(id: string, userId: string) {
    const agentForScope = await this.prisma.agent.findUnique({
      where: { id },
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
      throw new ForbiddenException('You do not have permission to view this agent');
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
      include: {
        workspace: {
          select: {
            id: true,
            name: true,
          },
        },
        executions: {
          take: 10,
          orderBy: {
            startedAt: 'desc',
          },
          select: {
            id: true,
            inputData: true,
            outputData: true,
            status: true,
            startedAt: true,
            completedAt: true,
            errorMessage: true,
          },
        },
        _count: {
          select: {
            executions: true,
          },
        },
      },
    });

    if (!agent) {
      throw new NotFoundException('Agent not found');
    }

    return {
      id: agent.id,
      name: agent.name,
      description: agent.description,
      prompt: agent.processPrompt,
      workspaceId: agent.workspaceId,
      isActive: agent.isActive,
      createdAt: agent.createdAt,
      updatedAt: agent.updatedAt,
      workspace: agent.workspace,
      recentExecutions: agent.executions,
      executionCount: agent._count.executions,
    };
  }

  /**
   * Update an agent
   */
  async update(id: string, updateAgentDto: UpdateAgentDto, userId: string) {
    const agentForScope = await this.prisma.agent.findUnique({
      where: { id },
      select: { workspaceId: true },
    });
    if (!agentForScope) {
      throw new NotFoundException('Agent not found');
    }

    const decision = await this.permissionsService.check({
      userId,
      permission: 'AGENT_EDIT' as any,
      scope: { type: 'workspace', workspaceId: agentForScope.workspaceId },
    });
    if (!decision.allowed) {
      throw new ForbiddenException('You do not have permission to edit this agent');
    }

    // Verify agent exists and user has access
    const existingAgent = await this.prisma.agent.findFirst({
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

    if (!existingAgent) {
      throw new NotFoundException('Agent not found');
    }

    const updateData: any = {};
    if (updateAgentDto.name !== undefined) updateData.name = updateAgentDto.name;
    if (updateAgentDto.description !== undefined) updateData.description = updateAgentDto.description;
    if (updateAgentDto.prompt !== undefined) updateData.processPrompt = updateAgentDto.prompt;
    if (updateAgentDto.isActive !== undefined) updateData.isActive = updateAgentDto.isActive;

    const agent = await this.prisma.agent.update({
      where: { id },
      data: updateData,
      include: {
        workspace: {
          select: {
            id: true,
            name: true,
          },
        },
        _count: {
          select: {
            executions: true,
          },
        },
      },
    });

    return {
      id: agent.id,
      name: agent.name,
      description: agent.description,
      prompt: agent.processPrompt,
      workspaceId: agent.workspaceId,
      isActive: agent.isActive,
      createdAt: agent.createdAt,
      updatedAt: agent.updatedAt,
      workspace: agent.workspace,
      executionCount: agent._count.executions,
    };
  }

  /**
   * Delete an agent
   */
  async remove(id: string, userId: string) {
    const agent = await this.prisma.agent.findUnique({
      where: { id },
      include: {
        workspace: true,
      },
    });

    if (!agent) {
      throw new NotFoundException('Agent not found');
    }

    const decision = await this.permissionsService.check({
      userId,
      permission: 'AGENT_DELETE' as any,
      scope: { type: 'workspace', workspaceId: agent.workspaceId },
    });
    if (!decision.allowed) {
      throw new ForbiddenException('You do not have permission to delete this agent');
    }

    // Verify user has admin or owner role in the workspace
    const userWorkspace = await this.prisma.userWorkspace.findFirst({
      where: {
        workspaceId: agent.workspaceId,
        userId,
        role: {
          in: ['admin', 'owner'],
        },
      },
    });

    if (!userWorkspace) {
      throw new ForbiddenException('You do not have permission to delete this agent');
    }

    await this.prisma.agent.delete({
      where: { id },
    });

    return { message: 'Agent deleted successfully' };
  }

  /**
   * Execute an agent - simple input -> AI processing -> output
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
   * Get execution history for an agent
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
   * Agent Template CRUD
   */
  async findAllTemplates() {
    return (this.prisma as any).agentTemplate.findMany({
      orderBy: { title: 'asc' },
    });
  }

  async findTemplateById(id: string) {
    const template = await (this.prisma as any).agentTemplate.findUnique({
      where: { id },
    });

    if (!template) {
      throw new NotFoundException('Agent template not found');
    }

    return template;
  }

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

  async deleteTemplate(id: string) {
    const existing = await (this.prisma as any).agentTemplate.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Agent template not found');
    }

    await (this.prisma as any).agentTemplate.delete({
      where: { id },
    });

    return { message: 'Agent template deleted successfully' };
  }

  /**
   * Private helper: Process input with AI
   * TODO: Replace with actual OpenAI API call in production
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
