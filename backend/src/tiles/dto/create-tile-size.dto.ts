import { IsNumber, Min } from 'class-validator';

export class CreateTileSizeDto {
  @IsNumber()
  @Min(0)
  width!: number;

  @IsNumber()
  @Min(0)
  height!: number;

  @IsNumber()
  @Min(0)
  coverage!: number;
}
