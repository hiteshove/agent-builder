import { Module } from '@nestjs/common';
import { CompanyService } from 'src/company/company.service';
import { CompanyController } from 'src/company/company.controller';
import { PrismaService } from 'src/prisma/prisma.service';
import { SuperAdminGuard } from 'src/auth/guards/super-admin.guard';
import { MailModule } from 'src/mail/mail.module';

@Module({
  imports: [MailModule],
  controllers: [CompanyController],
  providers: [CompanyService, PrismaService, SuperAdminGuard],
})
export class CompanyModule {}

