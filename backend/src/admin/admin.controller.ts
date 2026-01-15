import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CompanyScopeGuard } from '../auth/company-scope.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { Role } from '../auth/roles';
import { AdminService } from './admin.service';

@UseGuards(JwtAuthGuard, CompanyScopeGuard, RolesGuard)
@Roles(Role.OWNER)
@Controller('admin')
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get('dashboard')
  dashboard() {
    return this.admin.getDashboard();
  }

  @Get('users')
  listUsers() {
    return this.admin.listUsers();
  }

  @Get('projects')
  listProjects() {
    return this.admin.listProjects();
  }

  @Get('estimates')
  listEstimates() {
    return this.admin.listEstimates();
  }

  @Get('tiles')
  listTiles() {
    return this.admin.listTiles();
  }

  @Get('stock')
  listStock() {
    return this.admin.listStock();
  }
}
