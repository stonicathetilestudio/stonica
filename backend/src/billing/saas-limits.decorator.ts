import { SetMetadata } from '@nestjs/common';

export const SAAS_LIMITS_KEY = 'saas_limits';

export type SaasLimitType =
  | 'MAX_USERS'
  | 'MAX_PROJECTS'
  | 'MAX_AI'
  | 'MAX_STORAGE'
  | 'MAX_PDFS';

export type SaasLimitsConfig = {
  type: SaasLimitType;
  credits?: number;
  sizeBytes?: number;
};

export const SaasLimits = (...limits: SaasLimitsConfig[]) =>
  SetMetadata(SAAS_LIMITS_KEY, limits);
