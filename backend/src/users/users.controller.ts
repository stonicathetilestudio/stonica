import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CompanyScopeGuard } from '../auth/company-scope.guard';
import { Permissions } from '../auth/permissions.decorator';
import { Permission } from '../auth/permissions';
import { SaasLimits } from '../billing/saas-limits.decorator';
import { CreateStaffUserDto } from './dto/create-staff-user.dto';
import { SetUserPermissionsDto } from './dto/set-user-permissions.dto';
import { UsersService } from './users.service';

@UseGuards(JwtAuthGuard, CompanyScopeGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Permissions(Permission.USERS_MANAGE)
  @Get()
  listUsers() {
    return this.users.listUsers();
  }

  @Permissions(Permission.USERS_MANAGE)
  @Post()
  @SaasLimits({ type: 'MAX_USERS' })
  createStaff(@Body() dto: CreateStaffUserDto) {
    return this.users.createStaff(dto);
  }

  @Permissions(Permission.USERS_MANAGE)
  @Post(':userId/disable')
  disable(@Param('userId') userId: string) {
    return this.users.disableUser(userId);
  }

  @Permissions(Permission.PERMISSIONS_MANAGE)
  @Post(':userId/permissions')
  setPermissions(
    @Param('userId') userId: string,
    @Body() dto: SetUserPermissionsDto,
  ) {
    return this.users.setPermissions({ userId, permissions: dto.permissions });
  }
}
