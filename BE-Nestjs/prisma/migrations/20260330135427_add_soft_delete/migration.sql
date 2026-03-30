-- AlterTable
ALTER TABLE "public"."agent_templates" ADD COLUMN     "deletedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "public"."agents" ADD COLUMN     "deletedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "public"."companies" ADD COLUMN     "deletedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "public"."data_sources" ADD COLUMN     "deletedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "public"."files" ADD COLUMN     "deletedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "public"."invites" ADD COLUMN     "deletedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "public"."knowledge_base_files" ADD COLUMN     "deletedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "public"."knowledge_bases" ADD COLUMN     "deletedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "public"."users" ADD COLUMN     "deletedAt" TIMESTAMP(3),
ADD COLUMN     "lastLoginAt" TIMESTAMP(3),
ADD COLUMN     "lastLoginIp" TEXT;

-- AlterTable
ALTER TABLE "public"."workspaces" ADD COLUMN     "deletedAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "agent_templates_deletedAt_idx" ON "public"."agent_templates"("deletedAt");

-- CreateIndex
CREATE INDEX "agents_deletedAt_idx" ON "public"."agents"("deletedAt");

-- CreateIndex
CREATE INDEX "companies_deletedAt_idx" ON "public"."companies"("deletedAt");

-- CreateIndex
CREATE INDEX "data_sources_deletedAt_idx" ON "public"."data_sources"("deletedAt");

-- CreateIndex
CREATE INDEX "files_deletedAt_idx" ON "public"."files"("deletedAt");

-- CreateIndex
CREATE INDEX "invites_deletedAt_idx" ON "public"."invites"("deletedAt");

-- CreateIndex
CREATE INDEX "knowledge_base_files_deletedAt_idx" ON "public"."knowledge_base_files"("deletedAt");

-- CreateIndex
CREATE INDEX "knowledge_bases_deletedAt_idx" ON "public"."knowledge_bases"("deletedAt");

-- CreateIndex
CREATE INDEX "users_deletedAt_idx" ON "public"."users"("deletedAt");

-- CreateIndex
CREATE INDEX "workspaces_deletedAt_idx" ON "public"."workspaces"("deletedAt");
