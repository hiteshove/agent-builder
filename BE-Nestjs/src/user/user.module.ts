import { Module } from '@nestjs/common';
import { UserService } from './user.service';
import { UserController } from './user.controller';
import { NotSuperAdminGuard } from '../auth/guards/not-super-admin.guard';
import { UserAdminController } from './user-admin.controller';
import { SuperAdminGuard } from '../auth/guards/super-admin.guard';

@Module({
  controllers: [UserController, UserAdminController],
  providers: [UserService, NotSuperAdminGuard, SuperAdminGuard],
  exports: [UserService],
})
export class UserModule {}




