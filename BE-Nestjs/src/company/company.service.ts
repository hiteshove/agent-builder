import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../mail/mail.service';
import * as bcrypt from 'bcryptjs';
import { Permission, PermissionEffect } from '@prisma/client';
import { InviteCompanyMemberDto } from './dto/invite-company-member.dto';

interface CreateCompanyDto {
  name: string;
  ownerEmail?: string;
}

interface InviteOwnerDto {
  email: string;
}

@Injectable()
export class CompanyService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
  ) {}

  async create(createCompanyDto: CreateCompanyDto, userId: string) {
    const name = createCompanyDto.name.trim();
    if (!name) {
      throw new BadRequestException('Company name is required');
    }

    const company = await (this.prisma as any).company.create({
      data: {
        name,
        createdBy: userId,
      },
    });

    // Optionally assign an initial owner by email (different from creator)
    if (createCompanyDto.ownerEmail) {
      await this.inviteOwner(company.id, { email: createCompanyDto.ownerEmail });
    }

    return company;
  }

  async findAll() {
    return (this.prisma as any).company.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async findByUserId(userId: string) {
    const userCompanies = await (this.prisma as any).userCompany.findMany({
      where: { userId },
      include: {
        company: {
          select: {
            id: true,
            name: true,
            status: true,
            createdAt: true,
            updatedAt: true,
            _count: {
              select: {
                workspaces: true,
                members: true,
              },
            },
          },
        },
      },
      orderBy: { joinedAt: 'asc' },
    });

    return userCompanies.map((uc: any) => ({
      ...uc.company,
      role: uc.role,
      joinedAt: uc.joinedAt,
    }));
  }

  async findOne(id: string) {
    const company = await (this.prisma as any).company.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        status: true,
        createdBy: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            workspaces: true,
            members: true,
          },
        },
      },
    });

    if (!company) {
      throw new NotFoundException('Company not found');
    }

    return company;
  }

  async inviteOwner(companyId: string, inviteOwnerDto: InviteOwnerDto) {
    const company = await (this.prisma as any).company.findUnique({
      where: { id: companyId },
    });

    if (!company) {
      throw new NotFoundException('Company not found');
    }

    const email = inviteOwnerDto.email.trim().toLowerCase();
    if (!email) {
      throw new BadRequestException('Owner email is required');
    }

    let user = await this.prisma.user.findUnique({
      where: { email },
    });

    let tempPassword: string | null = null;

    if (!user) {
      tempPassword = Math.random().toString(36).slice(-10);
      const passwordHash = await bcrypt.hash(tempPassword, 12);

      user = await this.prisma.user.create({
        data: {
          email,
          name: email.split('@')[0],
          provider: 'LOCAL',
          passwordHash,
        },
      });
    }

    // Enforce single-owner: demote any existing owners first, then set the new owner.
    const membership = await this.prisma.$transaction(async (tx) => {
      await (tx as any).userCompany.updateMany({
        where: {
          companyId,
          role: 'owner',
        },
        data: {
          role: 'admin',
        },
      });

      return (tx as any).userCompany.upsert({
        where: {
          userId_companyId: {
            userId: user.id,
            companyId,
          },
        },
        update: {
          role: 'owner',
        },
        create: {
          userId: user.id,
          companyId,
          role: 'owner',
        },
      });
    });

    if (tempPassword) {
      await this.mailService.sendMail({
        to: user.email,
        subject: `You have been made owner of company "${company.name}"`,
        text: `Hello ${user.name},\n\nYou have been invited as an owner of the company "${company.name}".\n\nYour temporary password is: ${tempPassword}\n\nPlease log in with this password and change it immediately after first login.\n`,
      });
    } else {
      await this.mailService.sendMail({
        to: user.email,
        subject: `You have been made owner of company "${company.name}"`,
        text: `Hello ${user.name},\n\nYou have been invited as an owner of the company "${company.name}". Please log in with your existing credentials to access the company in Agent Builder.\n`,
      });
    }

    return {
      message: 'Company owner invited/assigned successfully',
      companyId,
      userId: user.id,
      membership,
    };
  }

  async transferOwnership(companyId: string, currentUserId: string, newOwnerEmail: string) {
    const email = newOwnerEmail.trim().toLowerCase();
    if (!email) {
      throw new BadRequestException('New owner email is required');
    }

    const company = await (this.prisma as any).company.findUnique({
      where: { id: companyId },
    });

    if (!company) {
      throw new NotFoundException('Company not found');
    }

    // Only current company owner can transfer ownership
    const currentOwner = await (this.prisma as any).userCompany.findFirst({
      where: {
        companyId,
        userId: currentUserId,
        role: 'owner',
      },
    });

    if (!currentOwner) {
      throw new BadRequestException('Only the company owner can transfer ownership');
    }

    const newOwnerUser = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!newOwnerUser) {
      throw new NotFoundException('User not found');
    }

    const newOwnerMembership = await (this.prisma as any).userCompany.findFirst({
      where: {
        companyId,
        userId: newOwnerUser.id,
      },
    });

    if (!newOwnerMembership) {
      throw new BadRequestException('User must be an existing member of the company to become owner');
    }

    const membership = await this.prisma.$transaction(async (tx) => {
      // Demote any existing owners (including current user) to admin
      await (tx as any).userCompany.updateMany({
        where: {
          companyId,
          role: 'owner',
        },
        data: {
          role: 'admin',
        },
      });

      // Promote the target user to owner
      return (tx as any).userCompany.update({
        where: { id: newOwnerMembership.id },
        data: { role: 'owner' },
      });
    });

    return {
      message: 'Company ownership transferred successfully',
      companyId,
      newOwnerUserId: newOwnerUser.id,
      membership,
    };
  }

  async inviteMember(
    companyId: string,
    currentUserId: string,
    payload: { email: string; role?: 'admin' | 'member'; overrides?: { permission: Permission; effect: PermissionEffect }[] },
  ) {
    const company = await (this.prisma as any).company.findUnique({
      where: { id: companyId },
    });

    if (!company) {
      throw new NotFoundException('Company not found');
    }

    const currentMembership = await (this.prisma as any).userCompany.findFirst({
      where: {
        companyId,
        userId: currentUserId,
        role: {
          in: ['owner', 'admin'],
        },
      },
    });

    if (!currentMembership) {
      throw new BadRequestException('Only company owners or admins can invite members');
    }

    const role = payload.role ?? 'member';
    if (role === 'admin' && currentMembership.role !== 'owner') {
      throw new BadRequestException('Only the company owner can invite another admin');
    }

    const email = payload.email.trim().toLowerCase();
    if (!email) {
      throw new BadRequestException('Member email is required');
    }

    const invitedDomain = this.getEmailDomain(email);
    const inviter = await this.prisma.user.findUnique({
      where: { id: currentUserId },
      select: { email: true },
    });
    const inviterDomain = inviter?.email ? this.getEmailDomain(inviter.email) : null;

    // Enforce company domain policy:
    // - If company has a domain, invited email must match it
    // - If company has no domain (legacy), set it based on inviter's domain, then enforce
    const companyDomain: string | null = company.domain ?? null;
    if (companyDomain) {
      if (invitedDomain !== companyDomain) {
        throw new BadRequestException(`Invited user's email domain must match company domain (${companyDomain})`);
      }
    } else {
      if (!inviterDomain) {
        throw new BadRequestException('Unable to validate inviter email domain');
      }
      if (invitedDomain !== inviterDomain) {
        throw new BadRequestException(`Invited user's email domain must match your company domain (${inviterDomain})`);
      }
      await (this.prisma as any).company.update({
        where: { id: companyId },
        data: { domain: inviterDomain },
      });
    }

    let user = await this.prisma.user.findUnique({
      where: { email },
    });

    let tempPassword: string | null = null;

    if (!user) {
      tempPassword = Math.random().toString(36).slice(-10);
      const passwordHash = await bcrypt.hash(tempPassword, 12);

      user = await this.prisma.user.create({
        data: {
          email,
          name: email.split('@')[0],
          provider: 'LOCAL',
          passwordHash,
        },
      });
    }

    const membership = await (this.prisma as any).userCompany.upsert({
      where: {
        userId_companyId: {
          userId: user.id,
          companyId,
        },
      },
      update: {
        role,
      },
      create: {
        userId: user.id,
        companyId,
        role,
      },
    });

    // Assign the invited user to the company's default workspace (first workspace created).
    // Workspace access is enforced via UserWorkspace membership, not UserCompany.
    const defaultWorkspace = await (this.prisma as any).workspace.findFirst({
      where: { companyId },
      orderBy: { createdAt: 'asc' },
      select: { id: true },
    });

    if (defaultWorkspace?.id) {
      const workspaceRole = role === 'admin' ? 'admin' : 'member';
      await (this.prisma as any).userWorkspace.upsert({
        where: {
          userId_workspaceId: {
            userId: user.id,
            workspaceId: defaultWorkspace.id,
          },
        },
        update: { role: workspaceRole },
        create: {
          userId: user.id,
          workspaceId: defaultWorkspace.id,
          role: workspaceRole,
        },
      });

      // Apply optional per-user overrides at the default workspace scope
      if (payload.overrides && payload.overrides.length > 0) {
        await this.prisma.$transaction(
          payload.overrides.map((o) =>
            (this.prisma as any).userPermissionOverride.upsert({
              where: {
                userId_permission_companyId_workspaceId: {
                  userId: user.id,
                  permission: o.permission,
                  companyId,
                  workspaceId: defaultWorkspace.id,
                },
              },
              update: { effect: o.effect },
              create: {
                userId: user.id,
                permission: o.permission,
                effect: o.effect,
                companyId,
                workspaceId: defaultWorkspace.id,
              },
            }),
          ),
        );
      }
    }

    if (tempPassword) {
      await this.mailService.sendMail({
        to: user.email,
        subject: `You have been invited to company "${company.name}"`,
        text: `Hello ${user.name},\n\nYou have been invited to join the company "${company.name}" as ${role}.\n\nYour temporary password is: ${tempPassword}\n\nPlease log in with this password and change it immediately after first login.\n`,
      });
    } else {
      await this.mailService.sendMail({
        to: user.email,
        subject: `You have been invited to company "${company.name}"`,
        text: `Hello ${user.name},\n\nYou have been invited to join the company "${company.name}" as ${role}.\n\nPlease log in with your existing credentials to access the company in Agent Builder.\n`,
      });
    }

    return {
      message: 'Company member invited/assigned successfully',
      companyId,
      userId: user.id,
      membership,
    };
  }

  async inviteMemberToMyCompany(
    currentUserId: string,
    payload: InviteCompanyMemberDto,
  ) {
    // Owner-controlled invite API (tenant-internal).
    // For POC we pick the first active company where inviter is owner.
    const membership = await (this.prisma as any).userCompany.findFirst({
      where: {
        userId: currentUserId,
        role: 'owner',
        company: { status: 'ACTIVE' },
      },
      orderBy: { joinedAt: 'desc' },
      select: { companyId: true },
    });

    if (!membership?.companyId) {
      throw new BadRequestException('Only the company owner can invite members');
    }

    return this.inviteMember(membership.companyId, currentUserId, payload);
  }

  private getEmailDomain(email: string): string {
    const at = email.lastIndexOf('@');
    if (at <= 0 || at === email.length - 1) {
      throw new BadRequestException('Invalid email');
    }
    return email.slice(at + 1).toLowerCase();
  }

  async listMembers(companyId: string, currentUserId: string) {
    const company = await (this.prisma as any).company.findUnique({
      where: { id: companyId },
    });

    if (!company) {
      throw new NotFoundException('Company not found');
    }

    const membership = await (this.prisma as any).userCompany.findFirst({
      where: {
        companyId,
        userId: currentUserId,
      },
    });

    if (!membership) {
      throw new BadRequestException('You are not a member of this company');
    }

    return (this.prisma as any).userCompany.findMany({
      where: { companyId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
          },
        },
      },
      orderBy: { joinedAt: 'asc' },
    });
  }

  async suspendCompany(companyId: string) {
    const company = await (this.prisma as any).company.update({
      where: { id: companyId },
      data: {
        status: 'SUSPENDED',
      },
    });

    return {
      message: 'Company suspended successfully',
      company,
    };
  }

  async activateCompany(companyId: string) {
    const company = await (this.prisma as any).company.update({
      where: { id: companyId },
      data: {
        status: 'ACTIVE',
      },
    });

    return {
      message: 'Company re-activated successfully',
      company,
    };
  }
}

