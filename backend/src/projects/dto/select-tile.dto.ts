import { IsNumber, IsOptional, IsUUID, Max, Min } from 'class-validator';

export class SelectTileDto {
  @IsUUID()
  tileSizeId!: string;

  @IsOptional()
  @IsUUID()
  tileBatchId?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(80)
  wastagePercent?: number;
}
