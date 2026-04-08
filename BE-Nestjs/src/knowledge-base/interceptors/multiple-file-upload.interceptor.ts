import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ConfigService } from '@nestjs/config';
import { Observable } from 'rxjs';

@Injectable()
export class MultipleFileUploadInterceptor implements NestInterceptor {
  constructor(private configService: ConfigService) {}

  async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<any>> {
    const maxFileSize = this.configService.get<number>('MAX_FILE_UPLOAD', 10 * 1024 * 1024);
    const maxFiles = 20; // Files are queued via BullMQ — allow up to 20 per request
    
    const filesInterceptor = new (FilesInterceptor('files', maxFiles, {
      limits: {
        fileSize: maxFileSize,
        files: maxFiles,
      },
    }))();

    return await filesInterceptor.intercept(context, next);
  }
}
