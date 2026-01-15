import { IsIn, IsNumber, IsOptional, Min } from 'class-validator';

export const SURFACE_OPENING_TYPES = [
  'WINDOW',
  'DOOR',
  'CUTOUT',
  'OTHER',
] as const;
export type SurfaceOpeningType = (typeof SURFACE_OPENING_TYPES)[number];

export class CreateSurfaceOpeningDto {
  @IsIn(SURFACE_OPENING_TYPES)
  type!: SurfaceOpeningType;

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
}
