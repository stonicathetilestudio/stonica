import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CompanyScopeGuard } from '../auth/company-scope.guard';
import { RunEstimateDto } from './dto/run-estimate.dto';
import { EstimatesService } from './estimates.service';

@Controller('estimates')
export class EstimatesController {
  constructor(private readonly estimates: EstimatesService) {}

  @UseGuards(JwtAuthGuard, CompanyScopeGuard)
  @Post('run')
  run(@Body() dto: RunEstimateDto) {
    return this.estimates.run(dto);
  }
}
