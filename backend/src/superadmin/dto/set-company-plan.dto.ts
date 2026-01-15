import { IsIn, IsOptional } from 'class-validator';

const PLAN_NAMES = ['FREE', 'PRO', 'ENTERPRISE'] as const;
export type PlanNameDto = (typeof PLAN_NAMES)[number];

const SUBSCRIPTION_STATUSES = ['ACTIVE', 'PAUSED', 'CANCELLED'] as const;
export type SubscriptionStatusDto = (typeof SUBSCRIPTION_STATUSES)[number];

export class SetCompanyPlanDto {
  @IsIn(PLAN_NAMES)
  planName!: PlanNameDto;

  @IsOptional()
  @IsIn(SUBSCRIPTION_STATUSES)
  status?: SubscriptionStatusDto;
}
