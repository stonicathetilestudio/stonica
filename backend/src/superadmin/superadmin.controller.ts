import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CreateCompanyDto } from './dto/create-company.dto';
import { SetCompanyStatusDto } from './dto/set-company-status.dto';
import { SetCompanyPlanDto } from './dto/set-company-plan.dto';
import { SuperAdminGuard } from './superadmin.guard';
import { SuperAdminService } from './superadmin.service';

@UseGuards(SuperAdminGuard)
@Controller('superadmin')
export class SuperAdminController {
  constructor(private readonly superAdmin: SuperAdminService) {}

  @Post('companies')
  createCompany(@Body() dto: CreateCompanyDto) {
    return this.superAdmin.createCompany({
      companyName: dto.companyName,
      companySlug: dto.companySlug,
      ownerEmail: dto.ownerEmail,
      ownerPassword: dto.ownerPassword,
    });
  }

  @Get('companies')
  listCompanies() {
    return this.superAdmin.listCompanies();
  }

  @Patch('companies/:id/status')
  setCompanyStatus(
    @Param('id') companyId: string,
    @Body() dto: SetCompanyStatusDto,
  ) {
    return this.superAdmin.setCompanyStatus({ companyId, status: dto.status });
  }

  @Post('companies/:id/plan')
  assignPlan(@Param('id') companyId: string, @Body() dto: SetCompanyPlanDto) {
    return this.superAdmin.assignPlan({
      companyId,
      planName: dto.planName,
      status: dto.status,
    });
  }

  @Get('usage')
  usage(@Query('periodStart') periodStartIso?: string) {
    return this.superAdmin.getUsage({ periodStartIso });
  }
}
