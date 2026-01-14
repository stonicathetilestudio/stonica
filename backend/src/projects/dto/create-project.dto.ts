import { IsOptional, IsString, MinLength } from 'class-validator';

export class CreateProjectDto {
  @IsString()
  @MinLength(1)
  clientName!: string;

  @IsOptional()
  @IsString()
  status?: string;
}
