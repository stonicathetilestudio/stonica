import { IsIn, IsNumber, Min } from 'class-validator';

export const SURFACE_TYPES = ['WALL', 'FLOOR', 'COUNTER'] as const;
export type SurfaceType = (typeof SURFACE_TYPES)[number];

export class CreateSurfaceDto {
  @IsIn(SURFACE_TYPES)
  type!: SurfaceType;

  @IsNumber()
  @Min(0)
  area!: number;
}
