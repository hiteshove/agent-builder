-- CreateTable
CREATE TABLE "public"."agent_templates" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "icon" TEXT NOT NULL,
    "iconBackgroundColor" TEXT NOT NULL,
    "prompt" TEXT NOT NULL,

    CONSTRAINT "agent_templates_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "knowledge_base_files_workspaceId_parentId_idx" ON "public"."knowledge_base_files"("workspaceId", "parentId");
