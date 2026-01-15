import { Controller, Get, Query, UseGuards } from '@nestjs/common';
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

  @Get('reports/sales')
  salesReport(@Query('from') from?: string, @Query('to') to?: string) {
    return this.admin.getSalesReport({ from, to });
  }

  @Get('reports/tile-usage')
  tileUsageReport(@Query('from') from?: string, @Query('to') to?: string) {
    return this.admin.getTileUsageReport({ from, to });
  }

  @Get('reports/stock')
  stockReport(@Query('from') from?: string, @Query('to') to?: string) {
    return this.admin.getStockReport({ from, to });
  }

  @Get('reports/conversion')
  conversionReport(@Query('from') from?: string, @Query('to') to?: string) {
    return this.admin.getConversionReport({ from, to });
  }
}
