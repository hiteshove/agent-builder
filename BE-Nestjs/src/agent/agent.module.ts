import { Module } from '@nestjs/common';
import { AgentService } from './agent.service';
import { AgentController } from './agent.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { NotSuperAdminGuard } from '../auth/guards/not-super-admin.guard';

@Module({
  imports: [PrismaModule],
  controllers: [AgentController],
  providers: [AgentService, NotSuperAdminGuard],
  exports: [AgentService],
})
export class AgentModule {}

