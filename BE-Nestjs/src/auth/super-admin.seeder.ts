import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class SuperAdminSeeder implements OnModuleInit {
  private readonly logger = new Logger(SuperAdminSeeder.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  async onModuleInit() {
    const email = this.configService.get<string>('SUPER_ADMIN_EMAIL');
    const password = this.configService.get<string>('SUPER_ADMIN_PASSWORD');
    const name = this.configService.get<string>('SUPER_ADMIN_NAME') ?? 'Super Admin';

    // If env vars are not set, do nothing
    if (!email || !password) {
      this.logger.log('SUPER_ADMIN_EMAIL or SUPER_ADMIN_PASSWORD not set; skipping Super Admin seeding.');
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Check if user already exists
    const existingUser = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      // Ensure they are Super Admin
      if ((existingUser as any).globalRole !== 'SUPER_ADMIN') {
        await this.prisma.user.update({
          where: { id: existingUser.id },
          data: {
            globalRole: 'SUPER_ADMIN' as any,
          },
        });
        this.logger.log(`Updated existing user ${normalizedEmail} to SUPER_ADMIN.`);
      } else {
        this.logger.log(`Super Admin ${normalizedEmail} already exists; no changes needed.`);
      }
      return;
    }

    // Create Super Admin
    const passwordHash = await bcrypt.hash(password, 12);

    await this.prisma.user.create({
      data: {
        email: normalizedEmail,
        name,
        passwordHash,
        provider: 'LOCAL' as any,
        globalRole: 'SUPER_ADMIN' as any,
      },
    });

    this.logger.log(`Super Admin ${normalizedEmail} created successfully.`);
  }
}

