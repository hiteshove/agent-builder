import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { KnowledgeBaseController } from './knowledge-base.controller';
import { KnowledgeBaseService } from './knowledge-base.service';
import { PrismaModule } from '../prisma/prisma.module';
import { FileUploadInterceptor } from './interceptors/file-upload.interceptor';
import { MultipleFileUploadInterceptor } from './interceptors/multiple-file-upload.interceptor';

@Module({
  imports: [PrismaModule, ConfigModule],
  controllers: [KnowledgeBaseController],
  providers: [KnowledgeBaseService, FileUploadInterceptor, MultipleFileUploadInterceptor],
  exports: [KnowledgeBaseService],
})
export class KnowledgeBaseModule {}
