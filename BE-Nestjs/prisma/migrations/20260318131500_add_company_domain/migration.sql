-- AlterTable
ALTER TABLE "public"."companies" ADD COLUMN "domain" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "companies_domain_key" ON "public"."companies"("domain");