import { IsEnum } from 'class-validator';
import { WorkspaceRole } from './add-member.dto';

export class UpdateMemberRoleDto {
  @IsEnum(WorkspaceRole)
  role: WorkspaceRole;
}
