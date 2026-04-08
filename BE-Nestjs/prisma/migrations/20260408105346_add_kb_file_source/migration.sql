-- CreateEnum
CREATE TYPE "public"."KbFileSourceType" AS ENUM ('LOCAL', 'S3', 'GOOGLE_DRIVE', 'ONEDRIVE', 'DROPBOX', 'EXTERNAL_URL');

-- AlterTable
ALTER TABLE "public"."knowledge_base_files" ADD COLUMN     "sourceType" "public"."KbFileSourceType" NOT NULL DEFAULT 'LOCAL',
ADD COLUMN     "sourceUrl" TEXT;
