import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateWorkspaceDto } from './dto/create-workspace.dto';
import { UpdateWorkspaceDto } from './dto/update-workspace.dto';
import { AddMemberDto, WorkspaceRole } from './dto/add-member.dto';
import { UpdateMemberRoleDto } from './dto/update-member-role.dto';
import { PERMISSIONS, Permission, PermissionEffect } from '../permissions/permissions.types';

@Injectable()
export class WorkspaceService {
  constructor(private prisma: PrismaService) {}

  async create(createWorkspaceDto: CreateWorkspaceDto, userId: string) {
    const { companyId, ...rest } = createWorkspaceDto;

    // Ensure user is an owner or admin of the company
    const userCompany = await (this.prisma as any).userCompany.findFirst({
      where: {
        companyId,
        userId,
        role: {
          in: ['owner', 'admin'],
        },
      },
    });

    if (!userCompany) {
      throw new ForbiddenException('You are not allowed to create workspaces for this company');
    }

    // Create workspace under the company and add creator as owner
    const workspace = await (this.prisma as any).workspace.create({
      data: {
        ...rest,
        companyId,
        users: {
          create: {
            userId,
            role: 'owner',
          },
        },
      },
      include: {
        users: {
          include: {
            user: {
              select: {
                id: true,
                email: true,
                name: true,
              },
            },
          },
        },
      },
    });

    return workspace;
  }

  async findAll(userId: string) {
    const workspaces = await this.prisma.workspace.findMany({
      where: {
        users: {
          some: {
            userId,
          },
        },
      },
      include: {
        users: {
          include: {
            user: {
              select: {
                id: true,
                email: true,
                name: true,
              },
            },
          },
        },
        _count: {
          select: {
            agents: true,
          },
        },
      },
    });

    return workspaces;
  }

  async findOne(id: string, userId: string) {
    const workspace = await this.prisma.workspace.findFirst({
      where: {
        id,
        users: {
          some: {
            userId,
          },
        },
      },
      include: {
        users: {
          include: {
            user: {
              select: {
                id: true,
                email: true,
                name: true,
              },
            },
          },
        },
        agents: {
          select: {
            id: true,
            name: true,
            description: true,
            createdAt: true,
          },
        },
        _count: {
          select: {
            agents: true,
          },
        },
      },
    });

    if (!workspace) {
      throw new NotFoundException('Workspace not found');
    }

    return workspace;
  }

  async update(id: string, updateWorkspaceDto: UpdateWorkspaceDto, userId: string) {
    // Check if user has permission to update (admin or owner)
    const userWorkspace = await this.prisma.userWorkspace.findFirst({
      where: {
        workspaceId: id,
        userId,
        role: {
          in: ['admin', 'owner'],
        },
      },
    });

    if (!userWorkspace) {
      throw new ForbiddenException('You do not have permission to update this workspace');
    }

    const workspace = await this.prisma.workspace.update({
      where: { id },
      data: updateWorkspaceDto,
      include: {
        users: {
          include: {
            user: {
              select: {
                id: true,
                email: true,
                name: true,
              },
            },
          },
        },
      },
    });

    return workspace;
  }

  async remove(id: string, userId: string) {
    // Check if user is the owner
    const userWorkspace = await this.prisma.userWorkspace.findFirst({
      where: {
        workspaceId: id,
        userId,
        role: 'owner',
      },
    });

    if (!userWorkspace) {
      throw new ForbiddenException('Only workspace owners can delete workspaces');
    }

    const now = new Date();

    // Cascade soft-delete children first
    await this.prisma.softDeleteMany('agent', { workspaceId: id });
    await this.prisma.softDeleteMany('knowledgeBase', { workspaceId: id });
    await this.prisma.softDeleteMany('knowledgeBaseFile', { workspaceId: id });

    // Soft-delete the workspace itself
    await this.prisma.softDelete('workspace', { id });

    return { message: 'Workspace deleted successfully' };
  }

  async addMember(workspaceId: string, addMemberDto: AddMemberDto, userId: string) {
    // Check if user has permission to add members (admin or owner)
    const userWorkspace = await this.prisma.userWorkspace.findFirst({
      where: {
        workspaceId,
        userId,
        role: {
          in: ['admin', 'owner'],
        },
      },
    });

    if (!userWorkspace) {
      throw new ForbiddenException('You do not have permission to add members to this workspace');
    }

    // Find the user to add
    const userToAdd = await this.prisma.user.findUnique({
      where: { email: addMemberDto.email },
    });

    if (!userToAdd) {
      throw new NotFoundException('User not found');
    }

    // Ensure the user belongs to the same company as the workspace
    const workspace = await (this.prisma as any).workspace.findUnique({
      where: { id: workspaceId },
      select: { companyId: true },
    });

    if (!workspace) {
      throw new NotFoundException('Workspace not found');
    }

    const userCompany = await (this.prisma as any).userCompany.findFirst({
      where: {
        userId: userToAdd.id,
        companyId: workspace.companyId,
      },
    });

    if (!userCompany) {
      throw new BadRequestException('User is not a member of the company for this workspace');
    }

    // Check if user is already a member
    const existingMember = await this.prisma.userWorkspace.findFirst({
      where: {
        workspaceId,
        userId: userToAdd.id,
      },
    });

    if (existingMember) {
      throw new BadRequestException('User is already a member of this workspace');
    }

    // Add the member
    const member = await this.prisma.userWorkspace.create({
      data: {
        workspaceId,
        userId: userToAdd.id,
        role: addMemberDto.role,
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
          },
        },
      },
    });

    return member;
  }

  async getMembers(workspaceId: string, userId: string) {
    // Check if user has access to this workspace
    const userWorkspace = await this.prisma.userWorkspace.findFirst({
      where: {
        workspaceId,
        userId,
      },
    });

    if (!userWorkspace) {
      throw new ForbiddenException('You do not have access to this workspace');
    }

    const members = await this.prisma.userWorkspace.findMany({
      where: {
        workspaceId,
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            createdAt: true,
          },
        },
      },
      orderBy: {
        joinedAt: 'asc',
      },
    });

    return members;
  }

  async updateMemberRole(
    workspaceId: string,
    memberId: string,
    updateMemberRoleDto: UpdateMemberRoleDto,
    userId: string,
  ) {
    // Check if user has permission to update roles (admin or owner)
    const userWorkspace = await this.prisma.userWorkspace.findFirst({
      where: {
        workspaceId,
        userId,
        role: {
          in: ['admin', 'owner'],
        },
      },
    });

    if (!userWorkspace) {
      throw new ForbiddenException('You do not have permission to update member roles');
    }

    // Check if trying to update owner role
    const memberToUpdate = await this.prisma.userWorkspace.findFirst({
      where: {
        workspaceId,
        userId: memberId,
      },
    });

    if (!memberToUpdate) {
      throw new NotFoundException('Member not found in this workspace');
    }

    if (memberToUpdate.role === 'owner' && updateMemberRoleDto.role !== 'owner') {
      throw new BadRequestException('Cannot change owner role');
    }

    const updatedMember = await this.prisma.userWorkspace.update({
      where: {
        id: memberToUpdate.id,
      },
      data: {
        role: updateMemberRoleDto.role,
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
          },
        },
      },
    });

    return updatedMember;
  }

  async removeMember(workspaceId: string, memberId: string, userId: string) {
    // Check if user has permission to remove members (admin or owner)
    const userWorkspace = await this.prisma.userWorkspace.findFirst({
      where: {
        workspaceId,
        userId,
        role: {
          in: ['admin', 'owner'],
        },
      },
    });

    if (!userWorkspace) {
      throw new ForbiddenException('You do not have permission to remove members from this workspace');
    }

    // Check if trying to remove owner
    const memberToRemove = await this.prisma.userWorkspace.findFirst({
      where: {
        workspaceId,
        userId: memberId,
      },
    });

    if (!memberToRemove) {
      throw new NotFoundException('Member not found in this workspace');
    }

    if (memberToRemove.role === 'owner') {
      throw new BadRequestException('Cannot remove workspace owner');
    }

    // Don't allow removing yourself
    if (memberId === userId) {
      throw new BadRequestException('You cannot remove yourself from the workspace');
    }

    await this.prisma.userWorkspace.delete({
      where: {
        id: memberToRemove.id,
      },
    });

    return { message: 'Member removed successfully' };
  }

  async setWorkspacePermissionOverride(
    workspaceId: string,
    actorUserId: string,
    targetUserId: string,
    permission: Permission,
    effect: PermissionEffect,
  ) {
    // Actor must be workspace admin/owner
    const actor = await this.prisma.userWorkspace.findFirst({
      where: {
        workspaceId,
        userId: actorUserId,
        role: { in: ['admin', 'owner'] },
      },
      select: { id: true },
    });

    if (!actor) {
      throw new ForbiddenException('You do not have permission to manage overrides for this workspace');
    }

    // Target must be a member of the workspace
    const target = await this.prisma.userWorkspace.findFirst({
      where: { workspaceId, userId: targetUserId },
      select: { id: true },
    });

    if (!target) {
      throw new BadRequestException('Target user is not a member of this workspace');
    }

    const override = await (this.prisma as any).userPermissionOverride.upsert({
      where: {
        userId_permission_companyId_workspaceId: {
          userId: targetUserId,
          permission,
          companyId: null,
          workspaceId,
        },
      },
      update: { effect },
      create: {
        userId: targetUserId,
        permission,
        effect,
        workspaceId,
      },
    });

    return { message: 'Permission override set', override };
  }

  async removeWorkspacePermissionOverride(
    workspaceId: string,
    actorUserId: string,
    targetUserId: string,
    permissionRaw: string,
  ) {
    // Actor must be workspace admin/owner
    const actor = await this.prisma.userWorkspace.findFirst({
      where: {
        workspaceId,
        userId: actorUserId,
        role: { in: ['admin', 'owner'] },
      },
      select: { id: true },
    });

    if (!actor) {
      throw new ForbiddenException('You do not have permission to manage overrides for this workspace');
    }

    const permission = permissionRaw as Permission;
    if (!PERMISSIONS.includes(permission)) {
      throw new BadRequestException('Invalid permission');
    }

    await (this.prisma as any).userPermissionOverride.deleteMany({
      where: {
        userId: targetUserId,
        permission,
        workspaceId,
        companyId: null,
      },
    });

    return { message: 'Permission override removed' };
  }
}
