import { IsIn } from 'class-validator';

const COMPANY_STATUSES = ['ACTIVE', 'PAUSED', 'CANCELLED'] as const;
export type CompanyStatusDto = (typeof COMPANY_STATUSES)[number];

export class SetCompanyStatusDto {
  @IsIn(COMPANY_STATUSES)
  status!: CompanyStatusDto;
}
