import { IsISO8601, IsUUID } from 'class-validator';

export class GenerateQuotationDto {
  @IsUUID()
  projectId!: string;

  @IsISO8601()
  versionCreatedAt!: string;
}
