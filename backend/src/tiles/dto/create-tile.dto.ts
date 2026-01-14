import { IsIn, IsOptional, IsString, MinLength } from 'class-validator';

export const TILE_TYPES = ['TILE', 'SLAB'] as const;
export type TileType = (typeof TILE_TYPES)[number];

export class CreateTileDto {
  @IsString()
  @MinLength(1)
  name!: string;

  @IsIn(TILE_TYPES)
  type!: TileType;

  @IsOptional()
  @IsString()
  brand?: string;

  @IsOptional()
  @IsString()
  collection?: string;

  @IsOptional()
  @IsString()
  finish?: string;
}
