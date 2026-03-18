import { Module } from '@nestjs/common';
import { UserService } from './user.service';
import { UserController } from './user.controller';
import { NotSuperAdminGuard } from '../auth/guards/not-super-admin.guard';

@Module({
  controllers: [UserController],
  providers: [UserService, NotSuperAdminGuard],
  exports: [UserService],
})
export class UserModule {}




