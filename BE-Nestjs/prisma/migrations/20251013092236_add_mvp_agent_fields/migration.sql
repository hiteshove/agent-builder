-- CreateEnum
CREATE TYPE "public"."NodeType" AS ENUM ('TRIGGER', 'ACTION', 'CONDITION', 'LOOP', 'PARALLEL', 'DELAY', 'WEBHOOK', 'LLM');

-- CreateEnum
CREATE TYPE "public"."ConnectorType" AS ENUM ('SLACK', 'DATABASE', 'WEBHOOK', 'EMAIL', 'FILE', 'API', 'GOOGLE_SHEETS', 'NOTION', 'TRELLO');

-- AlterTable
ALTER TABLE "public"."agents" ADD COLUMN     "actionConfig" TEXT,
ADD COLUMN     "actionType" TEXT,
ADD COLUMN     "aiModel" TEXT,
ADD COLUMN     "isActive" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "processPrompt" TEXT,
ADD COLUMN     "triggerConfig" TEXT,
ADD COLUMN     "triggerType" TEXT,
ADD COLUMN     "workflowConfig" JSONB;

-- CreateTable
CREATE TABLE "public"."workflow_nodes" (
    "id" TEXT NOT NULL,
    "agentId" TEXT NOT NULL,
    "nodeId" TEXT NOT NULL,
    "type" "public"."NodeType" NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "position" JSONB NOT NULL,
    "config" JSONB NOT NULL,
    "conditions" JSONB,
    "order" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "workflow_nodes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."workflow_connections" (
    "id" TEXT NOT NULL,
    "agentId" TEXT NOT NULL,
    "fromNodeId" TEXT NOT NULL,
    "toNodeId" TEXT NOT NULL,
    "condition" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "workflow_connections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."agent_connectors" (
    "id" TEXT NOT NULL,
    "agentId" TEXT NOT NULL,
    "type" "public"."ConnectorType" NOT NULL,
    "name" TEXT NOT NULL,
    "apiKey" TEXT,
    "webhookUrl" TEXT,
    "emailAddress" TEXT,
    "databaseUrl" TEXT,
    "config" JSONB,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "agent_connectors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."workflow_executions" (
    "id" TEXT NOT NULL,
    "agentId" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "inputData" TEXT,
    "outputData" TEXT,
    "errorMessage" TEXT,
    "input" JSONB,
    "output" JSONB,
    "logs" JSONB,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "workflow_executions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "workflow_nodes_nodeId_key" ON "public"."workflow_nodes"("nodeId");

-- CreateIndex
CREATE UNIQUE INDEX "workflow_nodes_agentId_nodeId_key" ON "public"."workflow_nodes"("agentId", "nodeId");

-- CreateIndex
CREATE UNIQUE INDEX "workflow_connections_agentId_fromNodeId_toNodeId_key" ON "public"."workflow_connections"("agentId", "fromNodeId", "toNodeId");

-- AddForeignKey
ALTER TABLE "public"."workflow_nodes" ADD CONSTRAINT "workflow_nodes_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "public"."agents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."workflow_connections" ADD CONSTRAINT "workflow_connections_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "public"."agents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."workflow_connections" ADD CONSTRAINT "workflow_connections_fromNodeId_fkey" FOREIGN KEY ("fromNodeId") REFERENCES "public"."workflow_nodes"("nodeId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."workflow_connections" ADD CONSTRAINT "workflow_connections_toNodeId_fkey" FOREIGN KEY ("toNodeId") REFERENCES "public"."workflow_nodes"("nodeId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."agent_connectors" ADD CONSTRAINT "agent_connectors_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "public"."agents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."workflow_executions" ADD CONSTRAINT "workflow_executions_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "public"."agents"("id") ON DELETE CASCADE ON UPDATE CASCADE;
