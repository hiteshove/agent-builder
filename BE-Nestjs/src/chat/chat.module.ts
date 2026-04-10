import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { NotSuperAdminGuard } from '../auth/guards/not-super-admin.guard';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [ConfigModule, PrismaModule],
  controllers: [ChatController],
  providers: [ChatService, NotSuperAdminGuard],
})
export class ChatModule {}

