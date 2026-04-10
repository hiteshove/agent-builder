import { Injectable, BadGatewayException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { PrismaService } from '../prisma/prisma.service';
import { SendChatMessageDto, StartChatSessionDto } from './dto/chat.dto';

@Injectable()
export class ChatService {
  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  private getAiBaseUrl() {
    return this.configService.get<string>('AI_SERVICE_URL', 'http://localhost:8001');
  }

  private getAnthropicApiKey() {
    return this.configService.get<string>('ANTHROPIC_API_KEY');
  }

  async startSession(dto: StartChatSessionDto, userId: string) {
    const agent = await this.prisma.agent.findFirst({
      where: {
        id: dto.agentId,
        deletedAt: null,
        workspace: { users: { some: { userId } } },
      },
      select: {
        id: true,
        name: true,
        status: true,
      },
    });
    if (!agent) throw new NotFoundException('Agent not found');
    if (agent.status !== 'running') {
      throw new ForbiddenException('Agent is not ready for chat');
    }

    const typeConfig = await (this.prisma as any).agentMetaData.findUnique({
      where: { agentId: dto.agentId },
      select: { welcomeMessage: true },
    });

    const welcomeMessage =
      typeConfig?.welcomeMessage || `Hello! I am ${agent.name}. How can I help you today?`;

    const session = await (this.prisma as any).chatSession.create({
      data: {
        agentId: dto.agentId,
        userId,
        status: 'active',
        welcomeMessage,
      },
    });

    return {
      sessionId: session.id,
      agentId: dto.agentId,
      createdAt: session.createdAt,
      status: session.status,
      welcomeMessage,
      suggestions: [],
    };
  }

  async getSessionHistory(sessionId: string, userId: string) {
    const session = await (this.prisma as any).chatSession.findFirst({
      where: { id: sessionId, userId },
      include: {
        messages: {
          orderBy: { timestamp: 'asc' },
        },
      },
    });
    if (!session) throw new NotFoundException('Session not found');

    return {
      sessionId: session.id,
      agentId: session.agentId,
      createdAt: session.createdAt,
      status: session.status,
      welcomeMessage: session.welcomeMessage,
      suggestions: [],
      history: session.messages.map((msg: any) => ({
        messageId: msg.id,
        sessionId: session.id,
        role: msg.role,
        response: msg.response,
        timestamp: msg.timestamp,
        products: msg.products ?? undefined,
        suggestions: msg.suggestions ?? undefined,
        categoryLabel: msg.categoryLabel ?? undefined,
        categoryUrl: msg.categoryUrl ?? undefined,
      })),
    };
  }

  async sendMessage(dto: SendChatMessageDto, userId: string) {
    const session = await (this.prisma as any).chatSession.findFirst({
      where: { id: dto.sessionId, userId },
      select: { id: true, status: true, agentId: true },
    });
    if (!session) throw new NotFoundException('Session not found');
    if (session.status !== 'active') throw new ForbiddenException('Session is closed');

    const agent = await this.prisma.agent.findUnique({
      where: { id: session.agentId },
      select: { workspaceId: true, status: true },
    });
    if (!agent) throw new NotFoundException('Agent not found');

    await (this.prisma as any).chatMessage.create({
      data: {
        sessionId: session.id,
        role: 'user',
        response: dto.message,
      },
    });

    const aiQueryUrl = `${this.getAiBaseUrl()}/agents/${session.agentId}/query`;
    const anthropicApiKey = this.getAnthropicApiKey();
    try {
      const response = await axios.post(
        aiQueryUrl,
        {
          query: dto.message,
          agentId: session.agentId,
          workspaceId: agent.workspaceId,
          nResults: 5,
          skipCache: false,
        },
        {
          headers: {
            'Content-Type': 'application/json',
            ...(anthropicApiKey
              ? { 'X-Anthropic-Api-Key': anthropicApiKey }
              : {}),
          },
          timeout: this.configService.get<number>('AI_CHAT_TIMEOUT_MS', 20000),
        },
      );

      const aiData = response.data || {};
      const botMessage = await (this.prisma as any).chatMessage.create({
        data: {
          sessionId: session.id,
          role: 'bot',
          response: aiData.answer || 'No response generated.',
          products: null,
          suggestions: null,
          categoryLabel: null,
          categoryUrl: null,
        },
      });

      return {
        messageId: botMessage.id,
        sessionId: session.id,
        response: botMessage.response,
        timestamp: botMessage.timestamp,
        suggestions: [],
        products: [],
      };
    } catch (error) {
      throw new BadGatewayException('Failed to get AI response');
    }
  }

  async closeSession(sessionId: string, userId: string) {
    const session = await (this.prisma as any).chatSession.findFirst({
      where: { id: sessionId, userId },
      select: { id: true },
    });
    if (!session) throw new NotFoundException('Session not found');

    await (this.prisma as any).chatSession.update({
      where: { id: sessionId },
      data: { status: 'closed' },
    });

    return { sessionId, status: 'closed' };
  }
}

