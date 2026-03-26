import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { SuperAdminGuard } from '../auth/guards/super-admin.guard';
import { AgentService } from './agent.service';
import { CreateAgentTemplateDto, UpdateAgentTemplateDto } from './dto/agent-template.dto';

@Controller('agent-templates')
@UseGuards(JwtAuthGuard)
export class AgentTemplateController {
  constructor(private readonly agentService: AgentService) {}

  // View access for all authenticated users (including super admin)
  @Get()
  findAll() {
    return this.agentService.findAllTemplates();
  }

  // View access for all authenticated users (including super admin)
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.agentService.findTemplateById(id);
  }

  // Write access: super admin only
  @Post()
  @UseGuards(SuperAdminGuard)
  create(@Body() dto: CreateAgentTemplateDto) {
    return this.agentService.createTemplate(dto);
  }

  // Write access: super admin only
  @Patch(':id')
  @UseGuards(SuperAdminGuard)
  update(@Param('id') id: string, @Body() dto: UpdateAgentTemplateDto) {
    return this.agentService.updateTemplate(id, dto);
  }

  // Delete access: super admin only
  @Delete(':id')
  @UseGuards(SuperAdminGuard)
  remove(@Param('id') id: string) {
    return this.agentService.deleteTemplate(id);
  }
}

