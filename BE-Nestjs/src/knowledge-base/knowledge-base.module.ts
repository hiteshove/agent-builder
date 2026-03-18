import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { KnowledgeBaseController } from './knowledge-base.controller';
import { KnowledgeBaseService } from './knowledge-base.service';
import { PrismaModule } from '../prisma/prisma.module';
import { FileUploadInterceptor } from './interceptors/file-upload.interceptor';
import { MultipleFileUploadInterceptor } from './interceptors/multiple-file-upload.interceptor';
import { NotSuperAdminGuard } from '../auth/guards/not-super-admin.guard';

@Module({
  imports: [PrismaModule, ConfigModule],
  controllers: [KnowledgeBaseController],
  providers: [KnowledgeBaseService, FileUploadInterceptor, MultipleFileUploadInterceptor, NotSuperAdminGuard],
  exports: [KnowledgeBaseService],
})
export class KnowledgeBaseModule {}
