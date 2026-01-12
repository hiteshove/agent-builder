import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ConfigService } from '@nestjs/config';
import { Observable } from 'rxjs';

@Injectable()
export class FileUploadInterceptor implements NestInterceptor {
  constructor(private configService: ConfigService) {}

  async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<any>> {
    const maxFileSize = this.configService.get<number>('MAX_FILE_UPLOAD', 10 * 1024 * 1024);
    
    const fileInterceptor = new (FileInterceptor('file', {
      limits: {
        fileSize: maxFileSize,
      },
    }))();

    return await fileInterceptor.intercept(context, next);
  }
}
