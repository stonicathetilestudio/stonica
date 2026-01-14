import { IsNumber, Min } from 'class-validator';

export class SetTilePriceDto {
  @IsNumber()
  @Min(0)
  pricePerUnit!: number;
}
