import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Query,
} from '@nestjs/common';
import { AgentService } from './agent.service';
import { 
  CreateAgentDto, 
  UpdateAgentDto, 
  QueryAgentDto,
  ExecuteAgentDto,
  QueryExecutionDto,
  RetryAgentCreationDto,
} from './dto/agent.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { NotSuperAdminGuard } from '../auth/guards/not-super-admin.guard';
import { RequirePermission } from '../permissions/require-permission.decorator';
import { PermissionGuard } from '../permissions/permission.guard';

@Controller('agents')
@UseGuards(JwtAuthGuard, NotSuperAdminGuard)
export class AgentController {
  constructor(private readonly agentService: AgentService) {}

  /**
   * Create a new agent
   * POST /agents
   */
  @Post()
  @UseGuards(PermissionGuard)
  @RequirePermission('AGENT_CREATE', { type: 'workspace', from: 'body', key: 'workspaceId' })
  create(@Body() createAgentDto: CreateAgentDto, @CurrentUser() user: any) {
    return this.agentService.create(createAgentDto, user.id);
  }

  /**
   * Get all agents (optionally filtered)
   * GET /agents?workspaceId=xxx&isActive=true
   */
  @Get()
  findAll(@CurrentUser() user: any, @Query() queryAgentDto: QueryAgentDto) {
    return this.agentService.findAll(user.id, queryAgentDto);
  }

  /**
   * Get agents by workspace ID
   * GET /agents/workspace/:workspaceId
   */
  @Get('workspace/:workspaceId')
  findByWorkspace(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser() user: any,
  ) {
    return this.agentService.findByWorkspace(workspaceId, user.id);
  }

  /**
   * Get a single agent by ID
   * GET /agents/:id
   */
  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: any) {
    return this.agentService.findOne(id, user.id);
  }

  /**
   * Retry failed agent creation/ingestion
   * POST /agents/:id/retry-creation
   */
  @Post(':id/retry-creation')
  retryCreation(
    @Param('id') id: string,
    @Body() body: RetryAgentCreationDto,
    @CurrentUser() user: any,
  ) {
    return this.agentService.retryCreation(id, user.id, body);
  }

  /**
   * Update an agent
   * PATCH /agents/:id
   */
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateAgentDto: UpdateAgentDto,
    @CurrentUser() user: any,
  ) {
    return this.agentService.update(id, updateAgentDto, user.id);
  }

  /**
   * Delete an agent
   * DELETE /agents/:id
   */
  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser() user: any) {
    return this.agentService.remove(id, user.id);
  }

  /**
   * Execute an agent
   * POST /agents/execute
   */
  @Post('execute')
  execute(
    @Body() executeAgentDto: ExecuteAgentDto,
    @CurrentUser() user: any,
  ) {
    return this.agentService.execute(executeAgentDto.agentId, executeAgentDto, user.id);
  }

  /**
   * Get execution history for an agent
   * GET /agents/:id/executions
   */
  @Get(':id/executions')
  getExecutions(
    @Param('id') id: string,
    @CurrentUser() user: any,
    @Query() queryDto: QueryExecutionDto,
  ) {
    return this.agentService.getExecutions(id, user.id, queryDto);
  }

  /**
   * Get analytics for an agent
   * GET /agents/:id/analytics
   */
  @Get(':id/analytics')
  getAnalytics(
    @Param('id') id: string,
    @CurrentUser() user: any,
    @Query('period') period: string,
  ) {
    return this.agentService.getAnalytics(id, user.id, period || '30d');
  }
}
