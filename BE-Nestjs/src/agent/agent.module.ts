import { Module } from '@nestjs/common';
import { AgentService } from './agent.service';
import { AgentController } from './agent.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { NotSuperAdminGuard } from '../auth/guards/not-super-admin.guard';
import { PermissionsModule } from '../permissions/permissions.module';
import { AgentTemplatesSeeder } from './agent-templates.seeder';

@Module({
  imports: [PrismaModule, PermissionsModule],
  controllers: [AgentController],
  providers: [AgentService, NotSuperAdminGuard, AgentTemplatesSeeder],
  exports: [AgentService],
})
export class AgentModule {}

