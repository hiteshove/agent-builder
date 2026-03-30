import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from './prisma.service';
import * as fs from 'fs';

/**
 * Scheduled job that permanently hard-deletes soft-deleted records
 * after a configurable retention period.
 *
 * Runs daily at 3 AM. Deletes in leaf-to-parent order to respect FK constraints.
 * Also cleans up physical disk files for KnowledgeBaseFile records.
 */
@Injectable()
export class CleanupService {
  private readonly logger = new Logger(CleanupService.name);

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_3AM)
  async handleCleanup() {
    const retentionDays = this.configService.get<number>('SOFT_DELETE_RETENTION_DAYS', 90);
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - retentionDays);

    this.logger.log(`Starting soft-delete cleanup. Purging records deleted before ${cutoffDate.toISOString()}`);

    const client = this.prisma.$allRecords;
    const where = { deletedAt: { not: null, lt: cutoffDate } };

    try {
      // Delete in leaf-to-parent order to respect foreign key constraints.

      // 1. DataSourceFile (leaf)
      const dataSourceFiles = await (client as any).dataSourceFile.deleteMany({ where });
      this.logCount('DataSourceFile', dataSourceFiles.count);

      // 2. DataSource
      const dataSources = await (client as any).dataSource.deleteMany({ where });
      this.logCount('DataSource', dataSources.count);

      // 3. KnowledgeBaseFile — also delete physical disk files
      const kbFilesToPurge = await (client as any).knowledgeBaseFile.findMany({
        where,
        select: { id: true, filePath: true, mimeType: true },
      });

      for (const file of kbFilesToPurge) {
        if (file.filePath && file.mimeType !== 'application/x-directory') {
          try {
            if (fs.existsSync(file.filePath)) {
              fs.unlinkSync(file.filePath);
            }
          } catch (err) {
            this.logger.warn(`Failed to delete disk file ${file.filePath}: ${err.message}`);
          }
        }
      }

      const kbFiles = await (client as any).knowledgeBaseFile.deleteMany({ where });
      this.logCount('KnowledgeBaseFile', kbFiles.count);

      // 4. KnowledgeBase
      const knowledgeBases = await (client as any).knowledgeBase.deleteMany({ where });
      this.logCount('KnowledgeBase', knowledgeBases.count);

      // 5. Agent (cascade will remove WorkflowNode, WorkflowConnection, AgentConnector, WorkflowExecution)
      const agents = await (client as any).agent.deleteMany({ where });
      this.logCount('Agent', agents.count);

      // 6. Workspace
      const workspaces = await (client as any).workspace.deleteMany({ where });
      this.logCount('Workspace', workspaces.count);

      // 7. Invite
      const invites = await (client as any).invite.deleteMany({ where });
      this.logCount('Invite', invites.count);

      // 8. Company
      const companies = await (client as any).company.deleteMany({ where });
      this.logCount('Company', companies.count);

      // 9. User (last — other entities may reference users)
      const users = await (client as any).user.deleteMany({ where });
      this.logCount('User', users.count);

      // 10. AgentTemplate (standalone)
      const templates = await (client as any).agentTemplate.deleteMany({ where });
      this.logCount('AgentTemplate', templates.count);

      this.logger.log('Soft-delete cleanup completed successfully.');
    } catch (error) {
      this.logger.error(`Soft-delete cleanup failed: ${error.message}`, error.stack);
    }
  }

  private logCount(model: string, count: number) {
    if (count > 0) {
      this.logger.log(`  Purged ${count} ${model} record(s)`);
    }
  }
}
