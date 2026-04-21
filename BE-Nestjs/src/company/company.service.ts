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
    const ownerDomain = this.getEmailDomain(email);

    // Keep company identity unique by domain:
    // - If company already has a domain, owner email must match it.
    // - If missing domain, set it from owner email only when no other company owns it.
    if (company.domain) {
      if (ownerDomain !== company.domain) {
        throw new BadRequestException(
          `Owner email domain must match company domain (${company.domain})`,
        );
      }
    } else {
      const existingCompanyWithDomain = await (this.prisma as any).company.findFirst({
        where: {
          domain: ownerDomain,
          id: { not: companyId },
        },
        select: { id: true, name: true },
      });
      if (existingCompanyWithDomain) {
        throw new BadRequestException(
          `A company is already registered with domain ${ownerDomain}`,
        );
      }
      await (this.prisma as any).company.update({
        where: { id: companyId },
        data: { domain: ownerDomain },
      });
    }

    let user = await this.prisma.user.findUnique({
      where: { email },
    });

    const frontendUrl = this.configService.get<string>('FRONTEND_URL') || 'http://localhost:3000';

    if (!user) {
      user = await this.prisma.user.create({
        data: {
          email,
          name: email.split('@')[0],
          provider: 'LOCAL',
          isActive: false,
        },
      });
    }

    const passwordSetupLink = await this.buildPasswordSetupLinkForInvite({
      userId: user.id,
      email: user.email,
      frontendUrl,
      companyId,
      role: 'owner',
    });

    // Keep company/workspace ownership aligned on owner invite.
    const defaultWorkspace = await (this.prisma as any).workspace.findFirst({
      where: { companyId },
      orderBy: { createdAt: 'asc' },
      select: { id: true },
    });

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

      const ownerMembership = await (tx as any).userCompany.upsert({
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

      if (defaultWorkspace?.id) {
        await (tx as any).userWorkspace.updateMany({
          where: {
            workspaceId: defaultWorkspace.id,
            role: 'owner',
          },
          data: {
            role: 'admin',
          },
        });

        await (tx as any).userWorkspace.upsert({
          where: {
            userId_workspaceId: {
              userId: user.id,
              workspaceId: defaultWorkspace.id,
            },
          },
          update: {
            role: 'owner',
          },
          create: {
            userId: user.id,
            workspaceId: defaultWorkspace.id,
            role: 'owner',
          },
        });
      }

      return ownerMembership;
    });

    const ownerInviteSubject = `You have been made owner of company "${company.name}"`;
    const ownerInviteMail = this.buildCompanyInviteEmail({
      recipientName: user.name,
      companyName: company.name,
      role: 'owner',
      passwordSetupLink,
      frontendUrl,
      title: 'You are now the company owner',
    });
    await this.mailService.sendMail({
      to: user.email,
      subject: ownerInviteSubject,
      text: ownerInviteMail.text,
      html: ownerInviteMail.html,
    });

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

    const inviter = await this.prisma.user.findUnique({
      where: { id: currentUserId },
      select: { email: true },
    });
    if (inviter?.email?.toLowerCase() === email) {
      throw new BadRequestException({
        message: 'You cannot invite yourself',
        errorCode: 'SELF_INVITE_NOT_ALLOWED',
      });
    }

    const invitedDomain = this.getEmailDomain(email);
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

    if (!user) {
      user = await this.prisma.user.create({
        data: {
          email,
          name: email.split('@')[0],
          provider: 'LOCAL',
          isActive: false,
        },
      });
    }

    const existingMembership = await (this.prisma as any).userCompany.findFirst({
      where: { companyId, userId: user.id },
      select: { id: true },
    });
    if (existingMembership) {
      throw new BadRequestException({
        message: 'This user is already or was previously a company member and cannot be re-invited',
        errorCode: 'ALREADY_MEMBER',
      });
    }

    const existingInvite = await (this.prisma as any).invite.findFirst({
      where: {
        companyId,
        userId: user.id,
        purpose: 'invite_password_setup',
      },
      select: { id: true },
      orderBy: { createdAt: 'desc' },
    });
    if (existingInvite) {
      throw new BadRequestException({
        message: 'This user has already been invited and cannot be re-invited',
        errorCode: 'ALREADY_INVITED',
      });
    }
    const passwordSetupLink = await this.buildPasswordSetupLinkForInvite({
      userId: user.id,
      email: user.email,
      frontendUrl,
      invitedByUserId: currentUserId,
      companyId,
      role,
    });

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
        const normalizedOverrides = this.normalizePermissionOverrides(payload.overrides);
        await this.prisma.$transaction(
          normalizedOverrides.map((o) =>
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

    const memberInviteSubject = `You have been invited to company "${company.name}"`;
    const memberInviteMail = this.buildCompanyInviteEmail({
      recipientName: user.name,
      companyName: company.name,
      role,
      passwordSetupLink,
      frontendUrl,
      title: `You are invited as ${role}`,
    });
    await this.mailService.sendMail({
      to: user.email,
      subject: memberInviteSubject,
      text: memberInviteMail.text,
      html: memberInviteMail.html,
    });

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
    const membership = await this.getOwnerOrAdminActiveCompanyMembership(currentUserId);
    return this.inviteMember(membership.companyId, currentUserId, payload);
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

      const normalizedOverrides = this.normalizePermissionOverrides(payload.overrides as { permission: Permission; effect: PermissionEffect }[]);
      await this.prisma.$transaction(
        normalizedOverrides.map((o) =>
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

  async remove(companyId: string, userId: string) {
    const companyOwnerId = await this.getOwnedActiveCompanyId(userId);

    if (companyOwnerId !== companyId) {
      throw new BadRequestException('You can only delete your own company');
    }

    // Find all workspaces belonging to this company
    const workspaces = await (this.prisma as any).workspace.findMany({
      where: { companyId },
      select: { id: true },
    });
    const workspaceIds = workspaces.map((w: any) => w.id);

    if (workspaceIds.length > 0) {
      // Cascade soft-delete workspace children
      await this.prisma.softDeleteMany('agent', { workspaceId: { in: workspaceIds } });
      await this.prisma.softDeleteMany('knowledgeBase', { workspaceId: { in: workspaceIds } });
      await this.prisma.softDeleteMany('knowledgeBaseFile', { workspaceId: { in: workspaceIds } });

      // Soft-delete workspaces
      await this.prisma.softDeleteMany('workspace', { companyId });
    }

    // Soft-delete invites for this company
    await this.prisma.softDeleteMany('invite', { companyId });

    // Soft-delete the company itself
    await this.prisma.softDelete('company', { id: companyId });

    return { message: 'Company deleted successfully' };
  }

  async listPendingInvitesInMyCompany(currentUserId: string) {
    const membership = await this.getOwnerOrAdminActiveCompanyMembership(currentUserId);
    const company = await (this.prisma as any).company.findUnique({
      where: { id: membership.companyId },
      select: { id: true, name: true },
    });

    const now = new Date();
    const pendingInvites = await (this.prisma as any).invite.findMany({
      where: {
        companyId: membership.companyId,
        purpose: 'invite_password_setup',
        status: 'PENDING',
        expiresAt: { gt: now },
      },
      select: {
        id: true,
        email: true,
        role: true,
        createdAt: true,
        expiresAt: true,
        invitedByUserId: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return {
      company,
      invites: pendingInvites,
    };
  }

  async revokeInviteInMyCompany(
    currentUserId: string,
    inviteLookup: { inviteId?: string; userId?: string },
  ) {
    const membership = await this.getOwnerOrAdminActiveCompanyMembership(currentUserId);

    const invite = inviteLookup.inviteId
      ? await (this.prisma as any).invite.findFirst({
          where: {
            id: inviteLookup.inviteId,
            companyId: membership.companyId,
            purpose: 'invite_password_setup',
          },
        })
      : await (this.prisma as any).invite.findFirst({
          where: {
            userId: inviteLookup.userId,
            companyId: membership.companyId,
            purpose: 'invite_password_setup',
          },
          orderBy: { createdAt: 'desc' },
        });

    if (!invite) {
      throw new NotFoundException('Invite not found');
    }

    if (invite.status !== 'PENDING' || invite.usedAt || invite.revokedAt) {
      throw new BadRequestException('Invite is not pending');
    }

    if (invite.expiresAt <= new Date()) {
      await (this.prisma as any).invite.update({
        where: { id: invite.id },
        data: { status: 'EXPIRED' },
      });
      throw new BadRequestException('Invite has already expired');
    }

    await (this.prisma as any).invite.update({
      where: { id: invite.id },
      data: {
        status: 'REVOKED',
        revokedAt: new Date(),
      },
    });

    return { message: 'Invite revoked successfully', inviteId: invite.id };
  }

  async resendInviteInMyCompany(
    currentUserId: string,
    inviteLookup: { inviteId?: string; userId?: string },
  ) {
    const membership = await this.getOwnerOrAdminActiveCompanyMembership(currentUserId);
    const company = await (this.prisma as any).company.findUnique({
      where: { id: membership.companyId },
      select: { id: true, name: true },
    });

    if (!company) {
      throw new NotFoundException('Company not found');
    }

    const invite = inviteLookup.inviteId
      ? await (this.prisma as any).invite.findFirst({
          where: {
            id: inviteLookup.inviteId,
            companyId: membership.companyId,
            purpose: 'invite_password_setup',
          },
        })
      : await (this.prisma as any).invite.findFirst({
          where: {
            userId: inviteLookup.userId,
            companyId: membership.companyId,
            purpose: 'invite_password_setup',
          },
          orderBy: { createdAt: 'desc' },
        });

    if (!invite) {
      throw new NotFoundException('Invite not found');
    }

    if (invite.status === 'USED' || invite.usedAt) {
      throw new BadRequestException('Invite is already used');
    }

    if (!['PENDING', 'REVOKED', 'EXPIRED'].includes(invite.status)) {
      throw new BadRequestException('Invite cannot be resent in its current status');
    }

    if (invite.status === 'PENDING' && invite.expiresAt <= new Date()) {
      await (this.prisma as any).invite.update({
        where: { id: invite.id },
        data: { status: 'EXPIRED' },
      });
    }

    const user = await this.prisma.user.findUnique({
      where: { id: invite.userId },
      select: { id: true, email: true, name: true },
    });

    if (!user) {
      throw new NotFoundException('Invited user not found');
    }

    const frontendUrl = this.configService.get<string>('FRONTEND_URL') || 'http://localhost:3000';
    const passwordSetupLink = await this.buildPasswordSetupLinkForInvite({
      userId: user.id,
      email: user.email,
      frontendUrl,
      invitedByUserId: currentUserId,
      companyId: membership.companyId,
      role: invite.role ?? 'member',
    });

    const memberInviteSubject = `You have been invited to company "${company.name}"`;
    const memberInviteMail = this.buildCompanyInviteEmail({
      recipientName: user.name,
      companyName: company.name,
      role: (invite.role as 'owner' | 'admin' | 'member') ?? 'member',
      passwordSetupLink,
      frontendUrl,
      title: `You are invited as ${(invite.role as 'owner' | 'admin' | 'member') ?? 'member'}`,
    });
    await this.mailService.sendMail({
      to: user.email,
      subject: memberInviteSubject,
      text: memberInviteMail.text,
      html: memberInviteMail.html,
    });

    return { message: 'Invite resent successfully', inviteId: invite.id };
  }

  async listPendingInvitesAsSuperAdmin(companyId: string) {
    const company = await (this.prisma as any).company.findUnique({
      where: { id: companyId },
      select: { id: true, name: true },
    });

    if (!company) {
      throw new NotFoundException('Company not found');
    }

    const now = new Date();
    const pendingInvites = await (this.prisma as any).invite.findMany({
      where: {
        companyId,
        purpose: 'invite_password_setup',
        status: 'PENDING',
        expiresAt: { gt: now },
      },
      select: {
        id: true,
        email: true,
        role: true,
        createdAt: true,
        expiresAt: true,
        invitedByUserId: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return {
      company,
      invites: pendingInvites,
    };
  }

  async revokeInviteAsSuperAdmin(companyId: string, inviteId: string) {
    const company = await (this.prisma as any).company.findUnique({
      where: { id: companyId },
      select: { id: true },
    });
    if (!company) {
      throw new NotFoundException('Company not found');
    }

    const invite = await (this.prisma as any).invite.findFirst({
      where: {
        id: inviteId,
        companyId,
        purpose: 'invite_password_setup',
      },
    });

    if (!invite) {
      throw new NotFoundException('Invite not found');
    }

    if (invite.status !== 'PENDING' || invite.usedAt || invite.revokedAt) {
      throw new BadRequestException('Invite is not pending');
    }

    if (invite.expiresAt <= new Date()) {
      await (this.prisma as any).invite.update({
        where: { id: invite.id },
        data: { status: 'EXPIRED' },
      });
      throw new BadRequestException('Invite has already expired');
    }

    await (this.prisma as any).invite.update({
      where: { id: invite.id },
      data: {
        status: 'REVOKED',
        revokedAt: new Date(),
      },
    });

    return { message: 'Invite revoked successfully', inviteId: invite.id };
  }

  async resendInviteAsSuperAdmin(companyId: string, inviteId: string) {
    const company = await (this.prisma as any).company.findUnique({
      where: { id: companyId },
      select: { id: true, name: true },
    });

    if (!company) {
      throw new NotFoundException('Company not found');
    }

    const invite = await (this.prisma as any).invite.findFirst({
      where: {
        id: inviteId,
        companyId,
        purpose: 'invite_password_setup',
      },
    });

    if (!invite) {
      throw new NotFoundException('Invite not found');
    }

    if (invite.status !== 'PENDING' || invite.usedAt || invite.revokedAt) {
      throw new BadRequestException('Only pending invites can be resent');
    }

    if (invite.expiresAt <= new Date()) {
      await (this.prisma as any).invite.update({
        where: { id: invite.id },
        data: { status: 'EXPIRED' },
      });
      throw new BadRequestException('Invite has already expired');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: invite.userId },
      select: { id: true, email: true, name: true },
    });

    if (!user) {
      throw new NotFoundException('Invited user not found');
    }

    const frontendUrl = this.configService.get<string>('FRONTEND_URL') || 'http://localhost:3000';
    const passwordSetupLink = await this.buildPasswordSetupLinkForInvite({
      userId: user.id,
      email: user.email,
      frontendUrl,
      companyId,
      role: invite.role ?? 'member',
    });

    const memberInviteSubject = `You have been invited to company "${company.name}"`;
    const memberInviteMail = this.buildCompanyInviteEmail({
      recipientName: user.name,
      companyName: company.name,
      role: (invite.role as 'owner' | 'admin' | 'member') ?? 'member',
      passwordSetupLink,
      frontendUrl,
      title: `You are invited as ${(invite.role as 'owner' | 'admin' | 'member') ?? 'member'}`,
    });
    await this.mailService.sendMail({
      to: user.email,
      subject: memberInviteSubject,
      text: memberInviteMail.text,
      html: memberInviteMail.html,
    });

    return { message: 'Invite resent successfully', inviteId: invite.id };
  }

  private getEmailDomain(email: string): string {
    const at = email.lastIndexOf('@');
    if (at <= 0 || at === email.length - 1) {
      throw new BadRequestException('Invalid email');
    }
    return email.slice(at + 1).toLowerCase();
  }

  /**
   * Business rule:
   * If VIEW permission is DENY for a resource group (AGENT/WORKSPACE/KB),
   * then all permissions in that same group must also be DENY.
   */
  private normalizePermissionOverrides(
    overrides: { permission: Permission; effect: PermissionEffect }[],
  ): { permission: Permission; effect: PermissionEffect }[] {
    const byPermission = new Map<Permission, PermissionEffect>();

    // Base merge: DENY always wins for the same permission.
    for (const override of overrides) {
      const existing = byPermission.get(override.permission);
      if (existing === 'DENY' || override.effect === 'DENY') {
        byPermission.set(override.permission, 'DENY');
      } else {
        byPermission.set(override.permission, 'ALLOW');
      }
    }

    // If *_VIEW is DENY, force DENY for all permissions sharing the same resource prefix.
    const deniedViewPrefixes = new Set<string>();
    for (const [permission, effect] of byPermission.entries()) {
      if (effect === 'DENY' && permission.endsWith('_VIEW')) {
        deniedViewPrefixes.add(permission.split('_')[0]);
      }
    }

    if (deniedViewPrefixes.size > 0) {
      for (const permission of PERMISSIONS) {
        const prefix = permission.split('_')[0];
        if (deniedViewPrefixes.has(prefix)) {
          byPermission.set(permission as Permission, 'DENY');
        }
      }
    }

    return Array.from(byPermission.entries()).map(([permission, effect]) => ({
      permission,
      effect,
    }));
  }

  private buildCompanyInviteEmail(params: {
    recipientName: string;
    companyName: string;
    role: 'owner' | 'admin' | 'member';
    passwordSetupLink: string | null;
    frontendUrl: string;
    title: string;
  }): { text: string; html: string } {
    const { recipientName, companyName, role, passwordSetupLink, frontendUrl, title } = params;
    const appUrl = frontendUrl.replace(/\/+$/, '');
    const ctaUrl = passwordSetupLink || appUrl;
    const ctaLabel = passwordSetupLink ? 'Set your password' : 'Open Agent Builder';
    const helperText = passwordSetupLink
      ? 'This secure link expires in 7 days.'
      : 'Use your existing credentials to continue.';

    const text = passwordSetupLink
      ? `Hello ${recipientName},\n\n${title}\nCompany: ${companyName}\nRole: ${role}\n\nSet your password (valid for 7 days):\n${passwordSetupLink}\n\n- Agent Builder Team`
      : `Hello ${recipientName},\n\n${title}\nCompany: ${companyName}\nRole: ${role}\n\nLogin to Agent Builder:\n${appUrl}\n\n- Agent Builder Team`;

    const html = `
      <div style="margin:0;padding:24px;background:#f3f6fb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#0f172a;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;">
          <tr>
            <td style="padding:28px 32px;background:linear-gradient(135deg,#0f172a,#1e3a8a);color:#ffffff;">
              <div style="font-size:12px;letter-spacing:1px;text-transform:uppercase;opacity:.85;">Agent Builder</div>
              <h1 style="margin:10px 0 0;font-size:24px;line-height:1.3;font-weight:700;">${title}</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 32px;">
              <p style="margin:0 0 14px;font-size:16px;line-height:1.6;">Hello ${recipientName},</p>
              <p style="margin:0 0 18px;font-size:15px;line-height:1.6;color:#334155;">
                You have been invited to <strong>${companyName}</strong> as <strong>${role}</strong>.
              </p>
              <table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 0 14px;">
                <tr>
                  <td style="border-radius:10px;background:#2563eb;">
                    <a href="${ctaUrl}" style="display:inline-block;padding:12px 20px;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;">
                      ${ctaLabel}
                    </a>
                  </td>
                </tr>
              </table>
              <p style="margin:0 0 18px;font-size:13px;line-height:1.6;color:#64748b;">${helperText}</p>
              <p style="margin:0;padding:12px 14px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;font-size:12px;line-height:1.5;color:#64748b;word-break:break-all;">
                If the button does not work, copy and paste this link:<br/>
                <a href="${ctaUrl}" style="color:#2563eb;text-decoration:none;">${ctaUrl}</a>
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 32px;border-top:1px solid #e2e8f0;font-size:12px;color:#94a3b8;">
              This email was sent by Agent Builder. If you did not expect this invitation, you can ignore this message.
            </td>
          </tr>
        </table>
      </div>
    `;

    return { text, html };
  }

  private async buildPasswordSetupLinkForInvite(params: {
    userId: string;
    email: string;
    frontendUrl: string;
    invitedByUserId?: string;
    companyId?: string;
    role?: 'owner' | 'admin' | 'member';
  }): Promise<string | null> {
    const user = await this.prisma.user.findUnique({
      where: { id: params.userId },
      select: {
        provider: true,
        passwordHash: true,
      },
    });

    if (!user || user.provider !== 'LOCAL' || user.passwordHash) {
      return null;
    }

    await (this.prisma as any).invite.updateMany({
      where: {
        userId: params.userId,
        purpose: 'invite_password_setup',
        status: 'PENDING',
      },
      data: {
        status: 'REVOKED',
        revokedAt: new Date(),
      },
    });

    const setupToken = await this.authService.generateInvitePasswordSetupToken({
      userId: params.userId,
      email: params.email,
      invitedByUserId: params.invitedByUserId,
      companyId: params.companyId,
      role: params.role,
    });
    return `${params.frontendUrl}/set-password?token=${encodeURIComponent(setupToken)}`;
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

    const members = await (this.prisma as any).userCompany.findMany({
      where: { companyId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            provider: true,
            passwordHash: true,
          },
        },
      },
      orderBy: { joinedAt: 'asc' },
    });

    return members.map((member: any) => ({
      id: member.id,
      role: member.role,
      joinedAt: member.user?.provider === 'LOCAL' && !member.user?.passwordHash ? null : member.joinedAt,
      user: {
        id: member.user?.id,
        email: member.user?.email,
        name: member.user?.name,
      },
    }));
  }

  async listMembersForMyCompany(currentUserId: string) {
    const membership = await this.getOwnerOrAdminActiveCompanyMembership(currentUserId);
    const members = await this.listMembersAsSuperAdmin(membership.companyId);

    // Fetch the latest invite for each member in this company
    const invites = await (this.prisma as any).invite.findMany({
      where: {
        companyId: membership.companyId,
        userId: { in: members.map((m: any) => m.user.id) },
      },
      orderBy: { createdAt: 'desc' },
      select: {
        userId: true,
        status: true,
      },
    });

    // Build a map of userId -> latest invite status
    const inviteStatusMap = new Map<string, string>();
    for (const invite of invites) {
      if (!inviteStatusMap.has(invite.userId)) {
        inviteStatusMap.set(invite.userId, invite.status);
      }
    }

    return members
      .filter((member: any) => member.user?.id !== currentUserId)
      .map((member: any) => ({
      ...member,
      inviteStatus: inviteStatusMap.get(member.user.id) ?? null,
      }));
  }

  async listMembersAsSuperAdmin(companyId: string) {
    const company = await (this.prisma as any).company.findUnique({
      where: { id: companyId },
    });

    if (!company) {
      throw new NotFoundException('Company not found');
    }

    const members = await (this.prisma as any).userCompany.findMany({
      where: { companyId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            provider: true,
            passwordHash: true,
          },
        },
      },
      orderBy: { joinedAt: 'asc' },
    });

    return members.map((member: any) => ({
      id: member.id,
      role: member.role,
      joinedAt: member.user?.provider === 'LOCAL' && !member.user?.passwordHash ? null : member.joinedAt,
      user: {
        id: member.user?.id,
        email: member.user?.email,
        name: member.user?.name,
      },
    }));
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

