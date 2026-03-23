import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../mail/mail.service';
import { Permission, PermissionEffect } from '@prisma/client';
import { InviteCompanyMemberDto } from './dto/invite-company-member.dto';
import { UpdateCompanyMemberDto } from './dto/update-company-member.dto';
import { PERMISSIONS } from '../permissions/permissions.types';
import { AuthService } from '../auth/auth.service';
import { ConfigService } from '@nestjs/config';

interface CreateCompanyDto {
  name: string;
  profilePictureUrl?: string;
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
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {}

  async create(createCompanyDto: CreateCompanyDto, userId: string) {
    const name = createCompanyDto.name.trim();
    if (!name) {
      throw new BadRequestException('Company name is required');
    }

    const company = await (this.prisma as any).company.create({
      data: {
        name,
        profilePictureUrl: createCompanyDto.profilePictureUrl,
        createdBy: userId,
      },
    });

    let ownerUserId: string | null = null;

    // Optionally assign an initial owner by email (different from creator)
    if (createCompanyDto.ownerEmail) {
      const ownerResult = await this.inviteOwner(company.id, { email: createCompanyDto.ownerEmail });
      ownerUserId = ownerResult.userId;
    }

    // Always create a default workspace for the company.
    // This ensures frontend login flows always find at least one workspace.
    const defaultWorkspace = await (this.prisma as any).workspace.create({
      data: {
        name,
        companyId: company.id,
      },
    });

    // If owner is available, ensure owner has access to the default workspace.
    if (ownerUserId) {
      await (this.prisma as any).userWorkspace.upsert({
        where: {
          userId_workspaceId: {
            userId: ownerUserId,
            workspaceId: defaultWorkspace.id,
          },
        },
        update: {
          role: 'owner',
        },
        create: {
          userId: ownerUserId,
          workspaceId: defaultWorkspace.id,
          role: 'owner',
        },
      });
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
            profilePictureUrl: true,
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
        profilePictureUrl: true,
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

    const frontendUrl = this.configService.get<string>('FRONTEND_URL') || 'http://localhost:3000';
    let passwordSetupLink: string | null = null;

    if (!user) {
      user = await this.prisma.user.create({
        data: {
          email,
          name: email.split('@')[0],
          provider: 'LOCAL',
        },
      });

      const setupToken = this.authService.generateInvitePasswordSetupToken(user.id, user.email);
      passwordSetupLink = `${frontendUrl}/set-password?token=${encodeURIComponent(setupToken)}`;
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

    if (passwordSetupLink) {
      await this.mailService.sendMail({
        to: user.email,
        subject: `You have been made owner of company "${company.name}"`,
        text: `Hello ${user.name},\n\nYou have been invited as an owner of the company "${company.name}".\n\nSet your password using this link (valid for 7 days):\n${passwordSetupLink}\n`,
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

    const frontendUrl = this.configService.get<string>('FRONTEND_URL') || 'http://localhost:3000';
    let passwordSetupLink: string | null = null;

    if (!user) {
      user = await this.prisma.user.create({
        data: {
          email,
          name: email.split('@')[0],
          provider: 'LOCAL',
        },
      });

      const setupToken = this.authService.generateInvitePasswordSetupToken(user.id, user.email);
      passwordSetupLink = `${frontendUrl}/set-password?token=${encodeURIComponent(setupToken)}`;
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

    if (passwordSetupLink) {
      await this.mailService.sendMail({
        to: user.email,
        subject: `You have been invited to company "${company.name}"`,
        text: `Hello ${user.name},\n\nYou have been invited to join the company "${company.name}" as ${role}.\n\nSet your password using this link (valid for 7 days):\n${passwordSetupLink}\n`,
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
    const companyId = await this.getOwnedActiveCompanyId(currentUserId);
    return this.inviteMember(companyId, currentUserId, payload);
  }

  async updateMemberInMyCompany(
    currentUserId: string,
    targetUserId: string,
    payload: UpdateCompanyMemberDto,
  ) {
    const actorMembership = await this.getOwnerOrAdminActiveCompanyMembership(currentUserId);
    const companyId = actorMembership.companyId;

    if (targetUserId === currentUserId && payload.role) {
      throw new BadRequestException('You cannot edit your own role via this endpoint');
    }

    const existingMembership = await (this.prisma as any).userCompany.findFirst({
      where: { companyId, userId: targetUserId },
    });
    if (!existingMembership) {
      throw new NotFoundException('Target user is not a member of your company');
    }

    const defaultWorkspace = await (this.prisma as any).workspace.findFirst({
      where: { companyId },
      orderBy: { createdAt: 'asc' },
      select: { id: true },
    });

    if (payload.name || payload.profilePictureUrl !== undefined) {
      const userData: any = {};
      if (payload.name) userData.name = payload.name.trim();
      if (payload.profilePictureUrl !== undefined) userData.profilePictureUrl = payload.profilePictureUrl;
      await this.prisma.user.update({
        where: { id: targetUserId },
        data: userData,
      } as any);
    }

    let updatedMembership = existingMembership;
    if (payload.role) {
      if (payload.role === 'admin' && actorMembership.role !== 'owner') {
        throw new BadRequestException('Only company owner can assign admin role');
      }

      updatedMembership = await (this.prisma as any).userCompany.update({
        where: { id: existingMembership.id },
        data: { role: payload.role },
      });

      // Keep role in default workspace aligned with company role.
      if (defaultWorkspace?.id) {
        const workspaceRole = payload.role === 'admin' ? 'admin' : 'member';
        await (this.prisma as any).userWorkspace.upsert({
          where: {
            userId_workspaceId: {
              userId: targetUserId,
              workspaceId: defaultWorkspace.id,
            },
          },
          update: { role: workspaceRole },
          create: {
            userId: targetUserId,
            workspaceId: defaultWorkspace.id,
            role: workspaceRole,
          },
        });
      }
    }

    if (payload.overrides && payload.overrides.length > 0) {
      if (!defaultWorkspace?.id) {
        throw new BadRequestException('No default workspace found for company');
      }

      await this.prisma.$transaction(
        payload.overrides.map((o) =>
          (this.prisma as any).userPermissionOverride.upsert({
            where: {
              userId_permission_companyId_workspaceId: {
                userId: targetUserId,
                permission: o.permission,
                companyId,
                workspaceId: defaultWorkspace.id,
              },
            },
            update: { effect: o.effect },
            create: {
              userId: targetUserId,
              permission: o.permission,
              effect: o.effect,
              companyId,
              workspaceId: defaultWorkspace.id,
            },
          }),
        ),
      );
    }

    return {
      message: 'Company member updated successfully',
      companyId,
      userId: targetUserId,
      membership: updatedMembership,
    };
  }

  async removeMemberPermissionOverrideInMyCompany(
    currentUserId: string,
    targetUserId: string,
    permissionRaw: string,
  ) {
    const companyId = await this.getOwnedActiveCompanyId(currentUserId);
    const permission = permissionRaw as Permission;
    if (!PERMISSIONS.includes(permission as any)) {
      throw new BadRequestException('Invalid permission');
    }

    const defaultWorkspace = await (this.prisma as any).workspace.findFirst({
      where: { companyId },
      orderBy: { createdAt: 'asc' },
      select: { id: true },
    });

    if (!defaultWorkspace?.id) {
      throw new BadRequestException('No default workspace found for company');
    }

    await (this.prisma as any).userPermissionOverride.deleteMany({
      where: {
        userId: targetUserId,
        permission,
        companyId,
        workspaceId: defaultWorkspace.id,
      },
    });

    return { message: 'Permission override removed', companyId, userId: targetUserId, permission };
  }

  private getEmailDomain(email: string): string {
    const at = email.lastIndexOf('@');
    if (at <= 0 || at === email.length - 1) {
      throw new BadRequestException('Invalid email');
    }
    return email.slice(at + 1).toLowerCase();
  }

  private async getOwnedActiveCompanyId(currentUserId: string): Promise<string> {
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
      throw new BadRequestException('Only the company owner can perform this action');
    }
    return membership.companyId;
  }

  private async getOwnerOrAdminActiveCompanyMembership(currentUserId: string): Promise<{ companyId: string; role: 'owner' | 'admin' }> {
    const membership = await (this.prisma as any).userCompany.findFirst({
      where: {
        userId: currentUserId,
        role: { in: ['owner', 'admin'] },
        company: { status: 'ACTIVE' },
      },
      orderBy: { joinedAt: 'desc' },
      select: { companyId: true, role: true },
    });
    if (!membership?.companyId) {
      throw new BadRequestException('Only company owner/admin can perform this action');
    }
    return membership as { companyId: string; role: 'owner' | 'admin' };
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

