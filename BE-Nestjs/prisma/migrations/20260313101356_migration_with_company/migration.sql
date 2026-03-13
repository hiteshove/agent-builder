/*
  Warnings:

  - Made the column `companyId` on table `workspaces` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "public"."workspaces" ALTER COLUMN "companyId" SET NOT NULL;
