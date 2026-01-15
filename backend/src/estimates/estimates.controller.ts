import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CompanyScopeGuard } from '../auth/company-scope.guard';
import { Permissions } from '../auth/permissions.decorator';
import { Permission } from '../auth/permissions';
import { SaasLimits } from '../billing/saas-limits.decorator';
import { RunEstimateDto } from './dto/run-estimate.dto';
import { EstimatesService } from './estimates.service';

@Controller('estimates')
export class EstimatesController {
  constructor(private readonly estimates: EstimatesService) {}

  @UseGuards(JwtAuthGuard, CompanyScopeGuard)
  @Get('project/:projectId')
  listForProject(@Param('projectId') projectId: string) {
    return this.estimates.listEstimateRuns(projectId);
  }

  @UseGuards(JwtAuthGuard, CompanyScopeGuard)
  @Get(':estimateRunId')
  getOne(@Param('estimateRunId') estimateRunId: string) {
    return this.estimates.getEstimateRun(estimateRunId);
  }

  @UseGuards(JwtAuthGuard, CompanyScopeGuard)
  @Post('run')
  @Permissions(Permission.ESTIMATES_RUN)
  @SaasLimits({ type: 'MAX_AI', credits: 1 })
  run(@Body() dto: RunEstimateDto) {
    return this.estimates.run(dto);
  }
}
