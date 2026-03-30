import { Prisma } from '@prisma/client';

/**
 * Prisma model names (camelCase accessor form) that support soft delete.
 */
export const SOFT_DELETE_MODELS = new Set([
  'user',
  'invite',
  'company',
  'workspace',
  'agent',
  'knowledgeBase',
  'dataSource',
  'dataSourceFile',
  'knowledgeBaseFile',
  'agentTemplate',
]);

function injectDeletedAtFilter(args: any): any {
  if (!args) {
    args = { where: { deletedAt: null } };
  } else if (!args.where) {
    args.where = { deletedAt: null };
  } else if (args.where.deletedAt === undefined) {
    args.where.deletedAt = null;
  }
  return args;
}

function isSoftDeleteModel(model: string | undefined): boolean {
  if (!model) return false;
  const accessor = model.charAt(0).toLowerCase() + model.slice(1);
  return SOFT_DELETE_MODELS.has(accessor);
}

/**
 * Prisma Client Extension that auto-filters soft-deleted records on read queries.
 *
 * Applies `deletedAt: null` to:
 *   findMany, findFirst, findUnique, findFirstOrThrow, findUniqueOrThrow,
 *   count, aggregate, groupBy
 *
 * NOTE: delete/deleteMany are NOT intercepted here — service methods must
 *       explicitly convert deletes to soft-deletes using the helpers on PrismaService.
 */
export const softDeleteExtension = Prisma.defineExtension({
  name: 'soft-delete-read-filter',
  query: {
    $allModels: {
      async findMany({ model, args, query }) {
        if (isSoftDeleteModel(model)) args = injectDeletedAtFilter(args);
        return query(args);
      },
      async findFirst({ model, args, query }) {
        if (isSoftDeleteModel(model)) args = injectDeletedAtFilter(args);
        return query(args);
      },
      async findUnique({ model, args, query }) {
        if (isSoftDeleteModel(model)) args = injectDeletedAtFilter(args);
        return query(args);
      },
      async findFirstOrThrow({ model, args, query }) {
        if (isSoftDeleteModel(model)) args = injectDeletedAtFilter(args);
        return query(args);
      },
      async findUniqueOrThrow({ model, args, query }) {
        if (isSoftDeleteModel(model)) args = injectDeletedAtFilter(args);
        return query(args);
      },
      async count({ model, args, query }) {
        if (isSoftDeleteModel(model)) args = injectDeletedAtFilter(args);
        return query(args);
      },
      async aggregate({ model, args, query }) {
        if (isSoftDeleteModel(model)) args = injectDeletedAtFilter(args);
        return query(args);
      },
      async groupBy({ model, args, query }) {
        if (isSoftDeleteModel(model)) args = injectDeletedAtFilter(args);
        return query(args);
      },
    },
  },
});
