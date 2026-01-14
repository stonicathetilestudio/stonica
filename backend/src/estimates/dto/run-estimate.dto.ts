import { IsIn, IsNumber, IsOptional, IsUUID, Max, Min } from 'class-validator';
import { PATTERN_TYPES, type PatternType } from '../engine/types';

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
}
