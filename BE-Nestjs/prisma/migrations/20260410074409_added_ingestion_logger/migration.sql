-- CreateTable
CREATE TABLE "public"."agent_ingestion_runs" (
    "id" TEXT NOT NULL,
    "agentId" TEXT NOT NULL,
    "externalJobId" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "workspaceId" TEXT,
    "userId" TEXT,
    "totalFiles" INTEGER NOT NULL DEFAULT 0,
    "filesProcessed" INTEGER NOT NULL DEFAULT 0,
    "totalChunks" INTEGER NOT NULL DEFAULT 0,
    "error" TEXT,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "agent_ingestion_runs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."agent_ingestion_files" (
    "id" TEXT NOT NULL,
    "ingestionRunId" TEXT NOT NULL,
    "fileId" TEXT,
    "filename" TEXT,
    "mimeType" TEXT,
    "fileUrlUsed" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "chunksIndexed" INTEGER NOT NULL DEFAULT 0,
    "error" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "agent_ingestion_files_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "agent_ingestion_runs_agentId_createdAt_idx" ON "public"."agent_ingestion_runs"("agentId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "agent_ingestion_runs_agentId_externalJobId_key" ON "public"."agent_ingestion_runs"("agentId", "externalJobId");

-- CreateIndex
CREATE INDEX "agent_ingestion_files_ingestionRunId_idx" ON "public"."agent_ingestion_files"("ingestionRunId");

-- CreateIndex
CREATE INDEX "agent_ingestion_files_fileId_idx" ON "public"."agent_ingestion_files"("fileId");

-- AddForeignKey
ALTER TABLE "public"."agent_ingestion_runs" ADD CONSTRAINT "agent_ingestion_runs_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "public"."agents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."agent_ingestion_files" ADD CONSTRAINT "agent_ingestion_files_ingestionRunId_fkey" FOREIGN KEY ("ingestionRunId") REFERENCES "public"."agent_ingestion_runs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."agent_ingestion_files" ADD CONSTRAINT "agent_ingestion_files_fileId_fkey" FOREIGN KEY ("fileId") REFERENCES "public"."knowledge_base_files"("id") ON DELETE SET NULL ON UPDATE CASCADE;
