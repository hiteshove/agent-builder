import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class UserService {
  constructor(private prisma: PrismaService) {}

  async create(createUserDto: CreateUserDto) {
    const { email, name, password, provider = 'LOCAL', providerId } = createUserDto;

    // Check if user already exists
    const existingUser = await this.prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      throw new ConflictException('User with this email already exists');
    }

    // Hash password if provided
    const passwordHash = password ? await bcrypt.hash(password, 12) : null;

    return this.prisma.user.create({
      data: {
        email,
        name,
        provider,
        providerId,
        passwordHash,
      },
    });
  }

  async findAll() {
    return this.prisma.user.findMany({
      select: {
        id: true,
        name: true,
        profilePictureUrl: true,
        isActive: true,
        email: true,
        provider: true,
        createdAt: true,
        updatedAt: true,
      } as any,
    } as any);
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        profilePictureUrl: true,
        email: true,
        provider: true,
        providerId: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
        termsAcceptedAt: true,
        globalRole: true,
        workspaces: {
          include: {
            workspace: true,
          },
        },
      } as any,
    } as any);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async findByEmail(email: string) {
    return this.prisma.user.findUnique({
      where: { email },
    });
  }

  async update(id: string, updateUserDto: UpdateUserDto) {
    const { password, ...rest } = updateUserDto;

    // Build update data object explicitly to satisfy typing
    const data: any = { ...rest };

    // Hash new password if provided
    if (password) {
      data.passwordHash = await bcrypt.hash(password, 12);
    }

    return this.prisma.user.update({
      where: { id },
      data,
      select: {
        id: true,
        name:true,
        profilePictureUrl: true,
        isActive: true,
        email: true,
        provider: true,
        createdAt: true,
        updatedAt: true,
      } as any,
    } as any);
  }

  async updateProfile(id: string, updateProfileDto: UpdateProfileDto) {
    const data: any = {};
    if (updateProfileDto.name !== undefined) {
      data.name = updateProfileDto.name.trim();
    }
    if (updateProfileDto.profilePictureUrl !== undefined) {
      data.profilePictureUrl = updateProfileDto.profilePictureUrl;
    }

    return this.prisma.user.update({
      where: { id },
      data,
      select: {
        id: true,
        name: true,
        profilePictureUrl: true,
        isActive: true,
        email: true,
        provider: true,
        createdAt: true,
        updatedAt: true,
      } as any,
    } as any);
  }

  async remove(id: string) {
    return this.prisma.user.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false },
    });
  }

  async validatePassword(password: string, hashedPassword: string): Promise<boolean> {
    return bcrypt.compare(password, hashedPassword);
  }

  async findByProviderId(providerId: string, provider: string) {
    return this.prisma.user.findFirst({
      where: {
        providerId,
        provider: provider as any,
      },
      include: {
        workspaces: {
          include: {
            workspace: true,
          },
        },
      },
    });
  }

  async updateProviderInfo(id: string, providerInfo: { provider: string; providerId: string }) {
    return this.prisma.user.update({
      where: { id },
      data: {
        provider: providerInfo.provider as any,
        providerId: providerInfo.providerId,
      },
      include: {
        workspaces: {
          include: {
            workspace: true,
          },
        },
      },
    });
  }

  async setActivation(id: string, isActive: boolean) {
    return this.prisma.user.update({
      where: { id },
      data: { isActive },
      select: {
        id: true,
        email: true,
        name: true,
        isActive: true,
        updatedAt: true,
      } as any,
    } as any);
  }
}

