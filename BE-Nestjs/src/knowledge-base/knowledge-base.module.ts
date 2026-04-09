import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { BullModule } from '@nestjs/bullmq';
import { KnowledgeBaseController } from './knowledge-base.controller';
import { KnowledgeBaseIngestionController } from './knowledge-base-ingestion.controller';
import { KnowledgeBaseService } from './knowledge-base.service';
import { PrismaModule } from '../prisma/prisma.module';
import { FileUploadInterceptor } from './interceptors/file-upload.interceptor';
import { MultipleFileUploadInterceptor } from './interceptors/multiple-file-upload.interceptor';
import { NotSuperAdminGuard } from '../auth/guards/not-super-admin.guard';
import { PermissionsModule } from '../permissions/permissions.module';
import { FILE_UPLOAD_QUEUE } from './queues/file-upload.constants';
import { FileUploadProcessor } from './queues/file-upload.processor';

@Module({
  imports: [
    PrismaModule,
    ConfigModule,
    PermissionsModule,
    BullModule.registerQueue({ name: FILE_UPLOAD_QUEUE }),
  ],
  controllers: [KnowledgeBaseController, KnowledgeBaseIngestionController],
  providers: [
    KnowledgeBaseService,
    FileUploadInterceptor,
    MultipleFileUploadInterceptor,
    NotSuperAdminGuard,
    FileUploadProcessor,
  ],
  exports: [KnowledgeBaseService],
})
export class KnowledgeBaseModule {}
