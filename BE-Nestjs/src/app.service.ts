import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHello(): string {
    return 'Get ready—amazing things are about to unfold!';
  }
}
