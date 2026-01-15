import {
  IsArray,
  IsInt,
  IsISO8601,
  IsOptional,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateReservationItemDto {
  @IsUUID()
  tileSizeId!: string;

  @IsOptional()
  @IsUUID()
  tileBatchId?: string;

  @IsInt()
  @Min(1)
  units!: number;
}

export class CreateReservationDto {
  @IsUUID()
  projectId!: string;

  @IsOptional()
  @IsUUID()
  estimateRunId?: string;

  @IsISO8601()
  expiresAt!: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateReservationItemDto)
  items!: CreateReservationItemDto[];
}
