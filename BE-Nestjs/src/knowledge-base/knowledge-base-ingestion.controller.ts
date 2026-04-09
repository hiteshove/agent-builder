import { Controller, Get, Param, Query, Res, UnauthorizedException } from '@nestjs/common';
import { Response } from 'express';
import { KnowledgeBaseService } from './knowledge-base.service';
import { ConfigService } from '@nestjs/config';

@Controller('knowledge-base')
export class KnowledgeBaseIngestionController {
  constructor(
    private readonly knowledgeBaseService: KnowledgeBaseService,
    private readonly configService: ConfigService,
  ) {}

  @Get('ingestion-download/:fileId')
  async ingestionDownload(
    @Param('fileId') fileId: string,
    @Query('token') token: string,
    @Res() res: Response,
  ) {
    const expectedToken = this.configService.get<string>('AI_INGESTION_BACKEND_TOKEN', '');
    if (!expectedToken || token !== expectedToken) {
      throw new UnauthorizedException('Invalid ingestion token');
    }

    const file = await this.knowledgeBaseService.getDownloadFileForIngestion(fileId);
    return res.download(file.filePath, file.filename);
  }
}

