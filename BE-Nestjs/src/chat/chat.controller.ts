import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { NotSuperAdminGuard } from '../auth/guards/not-super-admin.guard';
import { ChatService } from './chat.service';
import { SendChatMessageDto, StartChatSessionDto } from './dto/chat.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('api/chat')
@UseGuards(JwtAuthGuard, NotSuperAdminGuard)
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post('session')
  startSession(@Body() dto: StartChatSessionDto, @CurrentUser() user: any) {
    return this.chatService.startSession(dto, user.id);
  }

  @Get('session/:sessionId')
  getSessionHistory(@Param('sessionId') sessionId: string, @CurrentUser() user: any) {
    return this.chatService.getSessionHistory(sessionId, user.id);
  }

  @Post('message')
  sendMessage(@Body() dto: SendChatMessageDto, @CurrentUser() user: any) {
    return this.chatService.sendMessage(dto, user.id);
  }

  @Post('session/:sessionId/close')
  closeSession(@Param('sessionId') sessionId: string, @CurrentUser() user: any) {
    return this.chatService.closeSession(sessionId, user.id);
  }
}

