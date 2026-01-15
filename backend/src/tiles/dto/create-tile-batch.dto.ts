import { IsOptional, IsString, MinLength } from 'class-validator';

export class CreateTileBatchDto {
  @IsString()
  @MinLength(1)
  batchCode!: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  shadeCode?: string;
}
