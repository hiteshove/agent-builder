-- CreateEnum
CREATE TYPE "public"."AgentStatus" AS ENUM ('queued', 'running', 'stopped', 'error');

-- AlterTable
ALTER TABLE "public"."agents" ADD COLUMN     "role" TEXT,
ADD COLUMN     "status" "public"."AgentStatus" NOT NULL DEFAULT 'stopped',
ADD COLUMN     "type" TEXT,
ALTER COLUMN "isActive" SET DEFAULT false;

-- CreateTable
CREATE TABLE "public"."agent_knowledge_base_files" (
    "id" TEXT NOT NULL,
    "agentId" TEXT NOT NULL,
    "knowledgeBaseFileId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "agent_knowledge_base_files_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."agent_queue_jobs" (
    "id" TEXT NOT NULL,
    "agentId" TEXT NOT NULL,
    "estimatedCompletionAt" TIMESTAMP(3),
    "estimatedQueueSeconds" INTEGER,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "agent_queue_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."agent_type_configs" (
    "id" TEXT NOT NULL,
    "agentId" TEXT NOT NULL,
    "iframeUrl" TEXT,
    "sourcesType" TEXT,
    "sourcesDetail" TEXT,
    "title" TEXT,
    "description" TEXT,
    "tags" JSONB,
    "webhookUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "agent_type_configs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "agent_knowledge_base_files_agentId_knowledgeBaseFileId_key" ON "public"."agent_knowledge_base_files"("agentId", "knowledgeBaseFileId");

-- CreateIndex
CREATE UNIQUE INDEX "agent_queue_jobs_agentId_key" ON "public"."agent_queue_jobs"("agentId");

-- CreateIndex
CREATE UNIQUE INDEX "agent_type_configs_agentId_key" ON "public"."agent_type_configs"("agentId");

-- AddForeignKey
ALTER TABLE "public"."agent_knowledge_base_files" ADD CONSTRAINT "agent_knowledge_base_files_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "public"."agents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."agent_knowledge_base_files" ADD CONSTRAINT "agent_knowledge_base_files_knowledgeBaseFileId_fkey" FOREIGN KEY ("knowledgeBaseFileId") REFERENCES "public"."knowledge_base_files"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."agent_queue_jobs" ADD CONSTRAINT "agent_queue_jobs_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "public"."agents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."agent_type_configs" ADD CONSTRAINT "agent_type_configs_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "public"."agents"("id") ON DELETE CASCADE ON UPDATE CASCADE;
