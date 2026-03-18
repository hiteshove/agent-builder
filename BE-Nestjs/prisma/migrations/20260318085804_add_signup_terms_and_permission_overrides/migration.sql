-- CreateEnum
CREATE TYPE "public"."Permission" AS ENUM ('AGENT_CREATE');

-- CreateEnum
CREATE TYPE "public"."PermissionEffect" AS ENUM ('ALLOW', 'DENY');

-- AlterTable
ALTER TABLE "public"."users" ADD COLUMN     "termsAcceptedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "public"."user_permission_overrides" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "permission" "public"."Permission" NOT NULL,
    "effect" "public"."PermissionEffect" NOT NULL,
    "companyId" TEXT,
    "workspaceId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_permission_overrides_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "user_permission_overrides_userId_permission_idx" ON "public"."user_permission_overrides"("userId", "permission");

-- CreateIndex
CREATE UNIQUE INDEX "user_permission_overrides_userId_permission_companyId_works_key" ON "public"."user_permission_overrides"("userId", "permission", "companyId", "workspaceId");

-- AddForeignKey
ALTER TABLE "public"."user_permission_overrides" ADD CONSTRAINT "user_permission_overrides_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."user_permission_overrides" ADD CONSTRAINT "user_permission_overrides_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "public"."companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."user_permission_overrides" ADD CONSTRAINT "user_permission_overrides_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "public"."workspaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;
