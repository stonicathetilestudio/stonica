import { IsIn, IsNumber, IsOptional, IsUUID, Max, Min } from 'class-validator';
import {
  PATTERN_TYPES,
  TAX_MODES,
  TAX_SCOPES,
  type PatternType,
  type TaxMode,
  type TaxScope,
} from '../engine/types';

export class RunEstimateDto {
  @IsUUID()
  projectId!: string;

  @IsOptional()
  @IsIn(PATTERN_TYPES)
  pattern?: PatternType;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(80)
  dealerWastagePercent?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  transport?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  taxPercent?: number;

  @IsOptional()
  @IsIn(TAX_MODES)
  taxMode?: TaxMode;

  @IsOptional()
  @IsIn(TAX_SCOPES)
  taxScope?: TaxScope;
}
