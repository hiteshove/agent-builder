-- AlterTable
ALTER TABLE "public"."users" ADD COLUMN IF NOT EXISTS "profilePictureUrl" TEXT;

-- AlterTable
ALTER TABLE "public"."companies" ADD COLUMN IF NOT EXISTS "profilePictureUrl" TEXT;