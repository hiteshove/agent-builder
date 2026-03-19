import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { WorkspaceService } from './workspace.service';
import { CreateWorkspaceDto } from './dto/create-workspace.dto';
import { UpdateWorkspaceDto } from './dto/update-workspace.dto';
import { AddMemberDto } from './dto/add-member.dto';
import { UpdateMemberRoleDto } from './dto/update-member-role.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { NotSuperAdminGuard } from '../auth/guards/not-super-admin.guard';
import { SetPermissionOverrideDto } from '../permissions/dto/set-permission-override.dto';
import { PermissionGuard } from '../permissions/permission.guard';
import { RequirePermission } from '../permissions/require-permission.decorator';

@Controller('workspaces')
@UseGuards(JwtAuthGuard, NotSuperAdminGuard)
export class WorkspaceController {
  constructor(private readonly workspaceService: WorkspaceService) {}

  /**
   * Create a new workspace
   * The creator automatically becomes the owner
   */
  @Post()
  @UseGuards(PermissionGuard)
  @RequirePermission('WORKSPACE_CREATE', { type: 'company', from: 'body', key: 'companyId' })
  create(@Body() createWorkspaceDto: CreateWorkspaceDto, @CurrentUser() user: any) {
    return this.workspaceService.create(createWorkspaceDto, user.id);
  }

  /**
   * Get all workspaces the user is a member of
   */
  @Get()
  findAll(@CurrentUser() user: any) {
    return this.workspaceService.findAll(user.id);
  }

  /**
   * Get workspace details by ID
   * User must be a member of the workspace
   */
  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: any) {
    return this.workspaceService.findOne(id, user.id);
  }

  /**
   * Update workspace
   * User must be admin or owner
   */
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateWorkspaceDto: UpdateWorkspaceDto,
    @CurrentUser() user: any,
  ) {
    return this.workspaceService.update(id, updateWorkspaceDto, user.id);
  }

  /**
   * Delete workspace
   * Only workspace owners can delete workspaces
   */
  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser() user: any) {
    return this.workspaceService.remove(id, user.id);
  }

  /**
   * Add a member to workspace
   * User must be admin or owner
   */
  @Post(':id/members')
  addMember(
    @Param('id') workspaceId: string,
    @Body() addMemberDto: AddMemberDto,
    @CurrentUser() user: any,
  ) {
    return this.workspaceService.addMember(workspaceId, addMemberDto, user.id);
  }

  /**
   * Get all members of a workspace
   * User must be a member of the workspace
   */
  @Get(':id/members')
  getMembers(@Param('id') workspaceId: string, @CurrentUser() user: any) {
    return this.workspaceService.getMembers(workspaceId, user.id);
  }

  /**
   * Update member role
   * User must be admin or owner
   */
  @Patch(':id/members/:userId')
  updateMemberRole(
    @Param('id') workspaceId: string,
    @Param('userId') memberId: string,
    @Body() updateMemberRoleDto: UpdateMemberRoleDto,
    @CurrentUser() user: any,
  ) {
    return this.workspaceService.updateMemberRole(
      workspaceId,
      memberId,
      updateMemberRoleDto,
      user.id,
    );
  }

  /**
   * Remove member from workspace
   * User must be admin or owner
   * Cannot remove workspace owner or yourself
   */
  @Delete(':id/members/:userId')
  removeMember(
    @Param('id') workspaceId: string,
    @Param('userId') memberId: string,
    @CurrentUser() user: any,
  ) {
    return this.workspaceService.removeMember(workspaceId, memberId, user.id);
  }

  /**
   * Set a user-level permission override (allow/deny) at workspace scope.
   * Caller must be workspace admin/owner.
   */
  @Post(':id/permission-overrides/:userId')
  setPermissionOverride(
    @Param('id') workspaceId: string,
    @Param('userId') targetUserId: string,
    @Body() body: Omit<SetPermissionOverrideDto, 'workspaceId' | 'companyId'>,
    @CurrentUser() user: any,
  ) {
    return this.workspaceService.setWorkspacePermissionOverride(
      workspaceId,
      user.id,
      targetUserId,
      body.permission,
      body.effect,
    );
  }

  /**
   * Remove a user-level permission override at workspace scope.
   * Caller must be workspace admin/owner.
   */
  @Delete(':id/permission-overrides/:userId/:permission')
  removePermissionOverride(
    @Param('id') workspaceId: string,
    @Param('userId') targetUserId: string,
    @Param('permission') permission: string,
    @CurrentUser() user: any,
  ) {
    return this.workspaceService.removeWorkspacePermissionOverride(
      workspaceId,
      user.id,
      targetUserId,
      permission,
    );
  }
}
