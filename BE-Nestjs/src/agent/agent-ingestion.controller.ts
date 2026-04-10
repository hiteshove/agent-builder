import {
  Body,
  Controller,
  Headers,
  Param,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AgentService } from './agent.service';
import { AgentIngestionCallbackDto } from './dto/ingestion-callback.dto';

@Controller('agents')
export class AgentIngestionController {
  constructor(
    private readonly agentService: AgentService,
    private readonly configService: ConfigService,
  ) {}

  @Post(':id/ingestion/callback')
  async ingestionCallback(
    @Param('id') agentId: string,
    @Body() body: AgentIngestionCallbackDto,
    @Headers('x-ingestion-token') ingestionToken: string,
  ) {
    const expectedToken = this.configService.get<string>('AI_INGESTION_BACKEND_TOKEN', '');
    if (!expectedToken || ingestionToken !== expectedToken) {
      throw new UnauthorizedException('Invalid ingestion token');
    }

    return this.agentService.handleIngestionCallback(agentId, body);
  }
}

