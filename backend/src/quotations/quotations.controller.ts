import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CompanyScopeGuard } from '../auth/company-scope.guard';
import { GenerateQuotationDto } from './dto/generate-quotation.dto';
import { QuotationsService } from './quotations.service';

@Controller('quotations')
export class QuotationsController {
  constructor(private readonly quotations: QuotationsService) {}

  @UseGuards(JwtAuthGuard, CompanyScopeGuard)
  @Post('version')
  generateForVersion(@Body() dto: GenerateQuotationDto) {
    return this.quotations.generateForVersion(dto);
  }
}
