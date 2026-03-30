import { Controller, Get, Post, Body, Param, UseGuards, Patch, Delete, BadRequestException } from '@nestjs/common';
import { IsOptional, IsString, MinLength } from 'class-validator';
import { CompanyService } from './company.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { SuperAdminGuard } from '../auth/guards/super-admin.guard';
import { NotSuperAdminGuard } from '../auth/guards/not-super-admin.guard';
import { InviteCompanyMemberDto } from './dto/invite-company-member.dto';
import { UpdateCompanyMemberDto } from './dto/update-company-member.dto';
import { CreateCompanyDto } from './dto/create-company.dto';
import { InviteOwnerDto } from './dto/invite-owner.dto';
import { TransferOwnerDto } from './dto/transfer-owner.dto';
import { InviteMemberSuperAdminDto } from './dto/invite-member-super-admin.dto';
import { ResendCompanyInviteDto } from './dto/resend-company-invite.dto';
import { SuperAdminInviteActionDto } from './dto/super-admin-invite-action.dto';

class InviteActionDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  inviteId?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  userId?: string;
}

/**
 * Controller for managing companies.
 * All endpoints require authentication.
 * Some endpoints require Super Admin privileges.
 */
@Controller('companies')
@UseGuards(JwtAuthGuard)
export class CompanyController {
  constructor(private readonly companyService: CompanyService) { }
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
  @Post('owners')
  @UseGuards(SuperAdminGuard)
  inviteOwner(
    @Body() inviteOwnerDto: InviteOwnerDto,
  ) {
    return this.companyService.inviteOwner(inviteOwnerDto.companyId, inviteOwnerDto);
  }

  /**
   * Transfer company ownership to another existing company member.
   * Only accessible by the current company owner.
   * @param companyId - Company ID
   * @param body - New owner's email (must already be a company member)
   * @param user - Current user
   */
  @Post('owners/transfer')
  transferOwner(
    @Body() body: TransferOwnerDto,
    @CurrentUser() user: any,
  ) {
    return this.companyService.transferOwnership(body.companyId, user.id, body.email);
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
  @Post('admin/members')
  @UseGuards(SuperAdminGuard)
  inviteMember(
    @Body() body: InviteMemberSuperAdminDto,
    @CurrentUser() user: any,
  ) {
    return this.companyService.inviteMember(body.companyId, user.id, body);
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

  @Post('invites/resend')
  @UseGuards(NotSuperAdminGuard)
  resendInviteInMyCompany(
    @Body() body: ResendCompanyInviteDto,
    @CurrentUser() user: any,
  ) {
    if (!body?.inviteId && !body?.userId) {
      throw new BadRequestException('inviteId or userId is required');
    }
    return this.companyService.resendInviteInMyCompany(user.id, body);
  }

  @Post('invites/revoke')
  @UseGuards(NotSuperAdminGuard)
  revokeInviteInMyCompany(
    @Body() body: InviteActionDto,
    @CurrentUser() user: any,
  ) {
    if (!body?.inviteId && !body?.userId) {
      throw new BadRequestException('inviteId or userId is required');
    }
    return this.companyService.revokeInviteInMyCompany(user.id, body);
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

  @Post('admin/invites/resend')
  @UseGuards(SuperAdminGuard)
  resendInviteAsSuperAdmin(
    @Body() body: SuperAdminInviteActionDto,
  ) {
    return this.companyService.resendInviteAsSuperAdmin(body.companyId, body.inviteId);
  }

  @Post('admin/invites/revoke')
  @UseGuards(SuperAdminGuard)
  revokeInviteAsSuperAdmin(
    @Body() body: SuperAdminInviteActionDto,
  ) {
    return this.companyService.revokeInviteAsSuperAdmin(body.companyId, body.inviteId);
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

  @Delete(':id')
  @UseGuards(NotSuperAdminGuard)
  remove(@Param('id') companyId: string, @CurrentUser() user: any) {
    return this.companyService.remove(companyId, user.id);
  }
}
