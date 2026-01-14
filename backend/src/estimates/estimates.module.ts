import { Module } from '@nestjs/common';
import { EstimatesController } from './estimates.controller';
import { EstimatesService } from './estimates.service';
import { SurfaceIntelligenceService } from './engine/surface-intelligence.service';
import { PatternWastageService } from './engine/pattern-wastage.service';
import { InventoryValidationService } from './engine/inventory-validation.service';
import { LocalCostEngineService } from './engine/local-cost-engine.service';
import { RiskAssumptionsService } from './engine/risk-assumptions.service';
import { ConfidenceService } from './engine/confidence.service';

@Module({
  controllers: [EstimatesController],
  providers: [
    EstimatesService,
    SurfaceIntelligenceService,
    PatternWastageService,
    InventoryValidationService,
    LocalCostEngineService,
    RiskAssumptionsService,
    ConfidenceService,
  ],
})
export class EstimatesModule {}
