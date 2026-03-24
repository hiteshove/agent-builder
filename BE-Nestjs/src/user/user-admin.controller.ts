import { Controller, Param, Patch, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { SuperAdminGuard } from '../auth/guards/super-admin.guard';
import { UserService } from './user.service';

@Controller('admin/users')
@UseGuards(JwtAuthGuard, SuperAdminGuard)
export class UserAdminController {
  constructor(private readonly userService: UserService) {}

  @Patch(':id/activate')
  activate(@Param('id') id: string) {
    return this.userService.setActivation(id, true);
  }

  @Patch(':id/deactivate')
  deactivate(@Param('id') id: string) {
    return this.userService.setActivation(id, false);
  }
}
