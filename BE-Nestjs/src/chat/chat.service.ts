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

  private isPageIndexMode(workflowConfig: any): boolean {
    const decisionTree = workflowConfig?.logic?.decisionTree;
    return typeof decisionTree === 'string' && decisionTree.toLowerCase().includes('page index');
  }

  private buildSearchModeResponse(aiData: any): string {
    const results = Array.isArray(aiData?.results) ? aiData.results : [];
    if (!results.length) {
      return 'I could not find matching indexed content for this question.';
    }

    const topResults = results.slice(0, 3);
    const bulletList = topResults
      .map((item: any, index: number) => {
        const title = item?.title || `Result ${index + 1}`;
        const snippet = item?.contentSnippet || 'No snippet available.';
        return `- **${title}**: ${snippet}`;
      })
      .join('\n');

    return `I found these relevant indexed results:\n${bulletList}`;
  }

  private cleanSourceTitle(rawTitle: string): string {
    const title = (rawTitle || '').trim();
    if (!title) return 'Source';

    // Remove AI-generated type suffixes like " - csv", " - pdf", etc.
    return title
      .replace(/\s*-\s*(csv|pdf|txt|text|md)\s*$/i, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  private shouldExposeSourceUrl(url?: string): boolean {
    if (!url) return false;
    const normalized = String(url).trim().toLowerCase();
    if (!normalized.startsWith('http://') && !normalized.startsWith('https://')) return false;

    // Hide internal/private download URLs from end-user chat cards.
    if (
      normalized.includes('localhost:') ||
      normalized.includes('nest-app:') ||
      normalized.includes('ai-service:') ||
      normalized.includes('/knowledge-base/ingestion-download')
    ) {
      return false;
    }

    return true;
  }

  private mapAndNormalizeSources(rawSources: any[]): Array<{ title: string; url?: string }> {
    const mapped = rawSources.map((item: any, index: number) => {
      const rawTitle =
        item?.title ||
        item?.fileName ||
        item?.file_name ||
        item?.source ||
        `Result ${index + 1}`;
      const title = this.cleanSourceTitle(rawTitle);
      const rawUrl = item?.url || item?.sourceUrl || item?.fileUrl;
      const url = this.shouldExposeSourceUrl(rawUrl) ? rawUrl : undefined;
      return { title, url };
    });

    // Deduplicate repetitive chunk-level sources (same file repeated many times).
    const seen = new Set<string>();
    const deduped = mapped.filter((source) => {
      const key = `${source.title.toLowerCase()}|${source.url || ''}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    // Hide local/file-only sources from chat entirely.
    const publicOnly = deduped.filter((source) => Boolean(source.url));

    // Keep UI concise.
    return publicOnly.slice(0, 3);
  }

  private sanitizeChatResponseText(responseText: string): string {
    if (!responseText) return '';

    return responseText
      // Remove any inline source citations.
      .replace(/\[Source:\s*[^\]]+\]/gi, '')
      // Remove any raw URLs that may still leak from model output.
      .replace(/https?:\/\/\S+/gi, '')
      // Normalize whitespace left by removals.
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  private normalizeHistoryRole(role: string): 'user' | 'assistant' {
    return role === 'bot' || role === 'assistant' ? 'assistant' : 'user';
  }

  private buildChatHistoryFromMessages(
    messages: Array<{ role: string; response: string }>,
  ): Array<{ role: 'user' | 'assistant'; content: string }> {
    return messages
      .filter((msg) => typeof msg.response === 'string' && msg.response.trim().length > 0)
      .map((msg) => ({
        role: this.normalizeHistoryRole(msg.role),
        content: msg.response.trim(),
      }));
  }

  private normalizeProvidedChatHistory(
    chatHistory?: Array<{ role: string; content: string; timestamp?: string }>,
  ): Array<{ role: 'user' | 'assistant'; content: string }> {
    if (!Array.isArray(chatHistory)) return [];

    const enriched = chatHistory
      .filter(
        (item) =>
          item &&
          typeof item.role === 'string' &&
          typeof item.content === 'string' &&
          item.content.trim().length > 0,
      )
      .map((item, index) => {
        const parsed = item.timestamp ? Date.parse(item.timestamp) : NaN;
        return {
          role: item.role,
          content: item.content,
          parsedTimestamp: Number.isNaN(parsed) ? null : parsed,
          index,
        };
      })
      .sort((a, b) => {
        // If both timestamps are present, order by timestamp.
        if (a.parsedTimestamp !== null && b.parsedTimestamp !== null) {
          return a.parsedTimestamp - b.parsedTimestamp;
        }
        // Keep original order when timestamps are missing/invalid.
        return a.index - b.index;
      })
      .slice(-10)
      .map((item) => ({
        role: this.normalizeHistoryRole(item.role),
        content: item.content.trim(),
      }));

    return enriched;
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
      select: { workspaceId: true, status: true, workflowConfig: true },
    });
    if (!agent) throw new NotFoundException('Agent not found');

    await (this.prisma as any).chatMessage.create({
      data: {
        sessionId: session.id,
        role: 'user',
        response: dto.message,
      },
    });

    const providedHistory = this.normalizeProvidedChatHistory(dto.chatHistory);
    const dbHistory =
      providedHistory.length > 0
        ? []
        : await (this.prisma as any).chatMessage.findMany({
            where: { sessionId: session.id },
            orderBy: { timestamp: 'asc' },
            take: 10,
            select: {
              role: true,
              response: true,
            },
          });

    const chatHistory =
      providedHistory.length > 0
        ? providedHistory
        : this.buildChatHistoryFromMessages(dbHistory as Array<{ role: string; response: string }>);

    const isPageIndexMode = this.isPageIndexMode(agent.workflowConfig);
    const queryPath = isPageIndexMode ? 'query/search' : 'query/rag';
    const aiQueryUrl = `${this.getAiBaseUrl()}/agents/${session.agentId}/${queryPath}`;
    const anthropicApiKey = this.getAnthropicApiKey();
    try {
      const response = await axios.post(
        aiQueryUrl,
        {
          query: dto.message,
          agentId: session.agentId,
          workspaceId: agent.workspaceId,
          chatHistory,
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
      const rawSources = (Array.isArray(aiData?.sources) ? aiData.sources : aiData?.results) || [];
      const mappedSources = Array.isArray(rawSources) ? this.mapAndNormalizeSources(rawSources) : [];
      const responseTextRaw = isPageIndexMode
        ? this.buildSearchModeResponse(aiData)
        : aiData.answer || 'No response generated.';
      const responseText = this.sanitizeChatResponseText(responseTextRaw);

      const botMessage = await (this.prisma as any).chatMessage.create({
        data: {
          sessionId: session.id,
          role: 'bot',
          response: responseText,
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
        sources: mappedSources,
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

