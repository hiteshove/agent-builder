import { Injectable, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { softDeleteExtension, SOFT_DELETE_MODELS } from './soft-delete.extension';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  /**
   * An extended client that auto-filters soft-deleted records on all read queries.
   * Use `this.prisma.filtered.<model>.findMany(...)` when you want automatic
   * `deletedAt: null` filtering without adding it manually to every where clause.
   */
  public filtered!: ReturnType<PrismaClient['$extends']>;

  /**
   * Unfiltered client for cleanup jobs and admin operations.
   * Includes soft-deleted records. Use for scheduled hard-delete purges.
   */
  public $allRecords!: PrismaClient;

  async onModuleInit() {
    await this.$connect();
    this.filtered = (this as PrismaClient).$extends(softDeleteExtension);
    this.$allRecords = new PrismaClient();
    await this.$allRecords.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
    await this.$allRecords?.$disconnect();
  }

  /**
   * Soft-delete a single record by setting `deletedAt = now()`.
   * @param model - camelCase model name (e.g. 'user', 'agent', 'knowledgeBaseFile')
   * @param where - Prisma where clause (e.g. `{ id }`)
   */
  async softDelete(model: string, where: Record<string, any>) {
    return (this as any)[model].update({
      where,
      data: { deletedAt: new Date() },
    });
  }

  /**
   * Soft-delete multiple records by setting `deletedAt = now()`.
   * @param model - camelCase model name
   * @param where - Prisma where clause for matching records
   */
  async softDeleteMany(model: string, where: Record<string, any>) {
    return (this as any)[model].updateMany({
      where,
      data: { deletedAt: new Date() },
    });
  }
}

