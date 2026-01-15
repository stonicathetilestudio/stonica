import { IsIn, IsNumber, IsOptional, Max, Min } from 'class-validator';
import { PATTERN_TYPES, type PatternType } from '../../estimates/engine/types';

export const SURFACE_TYPES = ['WALL', 'FLOOR', 'COUNTER'] as const;
export type SurfaceType = (typeof SURFACE_TYPES)[number];

export class CreateSurfaceDto {
  @IsIn(SURFACE_TYPES)
  type!: SurfaceType;

  @IsNumber()
  @Min(0)
  area!: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  width?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  height?: number;

  @IsOptional()
  @IsIn(PATTERN_TYPES)
  patternOverride?: PatternType;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(359)
  orientationDeg?: number;
}
