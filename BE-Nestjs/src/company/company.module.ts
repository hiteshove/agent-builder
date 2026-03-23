import { Module } from '@nestjs/common';
import { CompanyService } from 'src/company/company.service';
import { CompanyController } from 'src/company/company.controller';
import { PrismaService } from 'src/prisma/prisma.service';
import { SuperAdminGuard } from 'src/auth/guards/super-admin.guard';
import { MailModule } from 'src/mail/mail.module';
import { AuthModule } from 'src/auth/auth.module';
import { ConfigModule } from '@nestjs/config';

@Module({
  imports: [MailModule, AuthModule, ConfigModule],
  controllers: [CompanyController],
  providers: [CompanyService, PrismaService, SuperAdminGuard],
})
export class CompanyModule {}

