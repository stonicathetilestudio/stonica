import { IsInt, Min } from 'class-validator';

export class SetBatchStockDto {
  @IsInt()
  @Min(0)
  availableUnits!: number;
}
