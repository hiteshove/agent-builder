import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { AgentService } from './agent.service';
import { AgentController } from './agent.controller';
import { AgentIngestionController } from './agent-ingestion.controller';
import { AgentTemplateController } from './agent-template.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { NotSuperAdminGuard } from '../auth/guards/not-super-admin.guard';
import { PermissionsModule } from '../permissions/permissions.module';
import { AgentTemplatesSeeder } from './agent-templates.seeder';
import { SuperAdminGuard } from '../auth/guards/super-admin.guard';
import { AGENT_INGESTION_QUEUE } from './queues/agent-ingestion.constants';
import { AgentIngestionProcessor } from './queues/agent-ingestion.processor';

@Module({
  imports: [
    PrismaModule,
    PermissionsModule,
    BullModule.registerQueue({ name: AGENT_INGESTION_QUEUE }),
  ],
  controllers: [AgentController, AgentIngestionController, AgentTemplateController],
  providers: [
    AgentService,
    NotSuperAdminGuard,
    SuperAdminGuard,
    AgentTemplatesSeeder,
    AgentIngestionProcessor,
  ],
  exports: [AgentService],
})
export class AgentModule {}

