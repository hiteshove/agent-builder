import { Module } from '@nestjs/common';
import { AgentService } from './agent.service';
import { AgentController } from './agent.controller';
import { AgentTemplateController } from './agent-template.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { NotSuperAdminGuard } from '../auth/guards/not-super-admin.guard';
import { PermissionsModule } from '../permissions/permissions.module';
import { AgentTemplatesSeeder } from './agent-templates.seeder';
import { SuperAdminGuard } from '../auth/guards/super-admin.guard';

@Module({
  imports: [PrismaModule, PermissionsModule],
  controllers: [AgentController, AgentTemplateController],
  providers: [AgentService, NotSuperAdminGuard, SuperAdminGuard, AgentTemplatesSeeder],
  exports: [AgentService],
})
export class AgentModule {}

