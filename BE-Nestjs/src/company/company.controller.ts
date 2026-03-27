import { Controller, Get, Post, Body, Param, UseGuards, Patch, Delete } from '@nestjs/common';
import { IsEmail, IsOptional, IsString, IsUrl, MinLength } from 'class-validator';
import { CompanyService } from './company.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { SuperAdminGuard } from '../auth/guards/super-admin.guard';
import { NotSuperAdminGuard } from '../auth/guards/not-super-admin.guard';
import { InviteCompanyMemberDto } from './dto/invite-company-member.dto';
import { UpdateCompanyMemberDto } from './dto/update-company-member.dto';

/**
 * DTO for creating a company
 */
class CreateCompanyDto {
  @IsString()
  @MinLength(1)
  name: string;

  @IsOptional()
  @IsUrl()
  profilePictureUrl?: string;

  @IsOptional()
  @IsEmail()
  ownerEmail?: string;
}

/**
 * DTO for inviting a company owner
 */
class InviteOwnerDto {
  @IsEmail()
  email: string;
}

/**
 * DTO for transferring company ownership
 */
class TransferOwnerDto {
  @IsEmail()
  email: string;
}

/**
 * Controller for managing companies.
 * All endpoints require authentication.
 * Some endpoints require Super Admin privileges.
 */
@Controller('companies')
@UseGuards(JwtAuthGuard)
export class CompanyController {
  constructor(private readonly companyService: CompanyService) {}

  /**
   * Get the current user's companies.
   * Returns all companies the user is a member of.
   * Note: This must be defined before @Get(':id') to avoid route collision.
   */
  @Get('me')
  getMyCompanies(@CurrentUser() user: any) {
    return this.companyService.findByUserId(user.id);
  }

  /**
   * Create a new company.
   * Only accessible by Super Admin.
   * @param createCompanyDto - Company details
   * @param user - Current user
   */
  @Post()
  @UseGuards(SuperAdminGuard)
  create(@Body() createCompanyDto: CreateCompanyDto, @CurrentUser() user: any) {
    return this.companyService.create(createCompanyDto, user.id);
  }

  /**
   * Invite or assign an owner to a company by email.
   * Enforces single-owner: existing owners are demoted.
   * Only accessible by Super Admin.
   * @param companyId - Company ID
   * @param inviteOwnerDto - Owner's email
   */
  @Post(':id/owners')
  @UseGuards(SuperAdminGuard)
  inviteOwner(
    @Param('id') companyId: string,
    @Body() inviteOwnerDto: InviteOwnerDto,
  ) {
    return this.companyService.inviteOwner(companyId, inviteOwnerDto);
  }

  /**
   * Transfer company ownership to another existing company member.
   * Only accessible by the current company owner.
   * @param companyId - Company ID
   * @param body - New owner's email (must already be a company member)
   * @param user - Current user
   */
  @Post(':id/owners/transfer')
  transferOwner(
    @Param('id') companyId: string,
    @Body() body: TransferOwnerDto,
    @CurrentUser() user: any,
  ) {
    return this.companyService.transferOwnership(companyId, user.id, body.email);
  }
  
    /**
   * Get all companies.
   * Only accessible by Super Admin.
   */
  @Get()
  @UseGuards(SuperAdminGuard)
  findAll() {
    return this.companyService.findAll();
  }

  /**
   * Invite a member to a company.
   * @param companyId - Company ID
   * @param body - Member's email and optional role
   * @param user - Current user
   */
  @Post(':id/members')
  inviteMember(
    @Param('id') companyId: string,
    @Body() body: { email: string; role?: 'admin' | 'member' },
    @CurrentUser() user: any,
  ) {
    return this.companyService.inviteMember(companyId, user.id, body);
  }

  /**
   * Invite a member to the inviter's company (no companyId required).
   * Only accessible by company owners/admins (tenant-internal).
   */
  @Post('members/invite')
  @UseGuards(NotSuperAdminGuard)
  inviteMemberToMyCompany(
    @Body() body: InviteCompanyMemberDto,
    @CurrentUser() user: any,
  ) {
    return this.companyService.inviteMemberToMyCompany(user.id, body);
  }

  /**
   * Update an existing member in owner's company:
   * - role (admin/member)
   * - permission overrides (upsert)
   */
  @Patch('members/:userId')
  @UseGuards(NotSuperAdminGuard)
  updateMemberInMyCompany(
    @Param('userId') targetUserId: string,
    @Body() body: UpdateCompanyMemberDto,
    @CurrentUser() user: any,
  ) {
    return this.companyService.updateMemberInMyCompany(user.id, targetUserId, body);
  }

  /**
   * Remove a specific permission override for a member
   * in owner's company default workspace scope.
   */
  @Delete('members/:userId/permissions/:permission')
  @UseGuards(NotSuperAdminGuard)
  removeMemberPermissionOverrideInMyCompany(
    @Param('userId') targetUserId: string,
    @Param('permission') permission: string,
    @CurrentUser() user: any,
  ) {
    return this.companyService.removeMemberPermissionOverrideInMyCompany(
      user.id,
      targetUserId,
      permission,
    );
  }

  @Get('invites/pending')
  @UseGuards(NotSuperAdminGuard)
  listPendingInvitesInMyCompany(@CurrentUser() user: any) {
    return this.companyService.listPendingInvitesInMyCompany(user.id);
  }

  @Post('invites/:inviteId/resend')
  @UseGuards(NotSuperAdminGuard)
  resendInviteInMyCompany(
    @Param('inviteId') inviteId: string,
    @CurrentUser() user: any,
  ) {
    return this.companyService.resendInviteInMyCompany(user.id, inviteId);
  }

  @Post('invites/:inviteId/revoke')
  @UseGuards(NotSuperAdminGuard)
  revokeInviteInMyCompany(
    @Param('inviteId') inviteId: string,
    @CurrentUser() user: any,
  ) {
    return this.companyService.revokeInviteInMyCompany(user.id, inviteId);
  }

  /**
   * List members of the current owner/admin's company (no companyId required).
   */
  @Get('members')
  @UseGuards(NotSuperAdminGuard)
  listMembersForMyCompany(@CurrentUser() user: any) {
    return this.companyService.listMembersForMyCompany(user.id);
  }

  /**
   * List members of a company.
   * Super Admin only.
   * @param companyId - Company ID
   */
  @Get(':id/members')
  @UseGuards(SuperAdminGuard)
  listMembers(@Param('id') companyId: string) {
    return this.companyService.listMembersAsSuperAdmin(companyId);
  }

  @Get(':id/invites/pending')
  @UseGuards(SuperAdminGuard)
  listPendingInvitesAsSuperAdmin(@Param('id') companyId: string) {
    return this.companyService.listPendingInvitesAsSuperAdmin(companyId);
  }

  @Post(':id/invites/:inviteId/resend')
  @UseGuards(SuperAdminGuard)
  resendInviteAsSuperAdmin(
    @Param('id') companyId: string,
    @Param('inviteId') inviteId: string,
  ) {
    return this.companyService.resendInviteAsSuperAdmin(companyId, inviteId);
  }

  @Post(':id/invites/:inviteId/revoke')
  @UseGuards(SuperAdminGuard)
  revokeInviteAsSuperAdmin(
    @Param('id') companyId: string,
    @Param('inviteId') inviteId: string,
  ) {
    return this.companyService.revokeInviteAsSuperAdmin(companyId, inviteId);
  }

  /**
   * Get details of a company by ID (including workspaces).
   * Only accessible by Super Admin.
   * @param id - Company ID
   */
  @Get(':id')
  @UseGuards(SuperAdminGuard)
  findOne(@Param('id') id: string) {
    return this.companyService.findOne(id);
  }

  /**
   * Suspend a company (Super Admin only).
   * @param companyId - Company ID
   */
  @Patch(':id/suspend')
  @UseGuards(SuperAdminGuard)
  suspend(@Param('id') companyId: string) {
    return this.companyService.suspendCompany(companyId);
  }

  /**
   * Activate a suspended company (Super Admin only).
   * @param companyId - Company ID
   */
  @Patch(':id/activate')
  @UseGuards(SuperAdminGuard)
  activate(@Param('id') companyId: string) {
    return this.companyService.activateCompany(companyId);
  }
}
