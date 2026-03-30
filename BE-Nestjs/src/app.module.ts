import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UserModule } from './user/user.module';
import { WorkspaceModule } from './workspace/workspace.module';
import { KnowledgeBaseModule } from './knowledge-base/knowledge-base.module';
import { AgentModule } from './agent/agent.module';
import { CompanyModule } from './company/company.module';
import { MailModule } from './mail/mail.module';
import { PermissionsModule } from './permissions/permissions.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    ScheduleModule.forRoot(),
    PrismaModule, 
    AuthModule, 
    UserModule, 
    WorkspaceModule, 
    CompanyModule,
    MailModule,
    KnowledgeBaseModule,
    AgentModule,
    PermissionsModule
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
