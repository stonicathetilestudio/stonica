import {
  CanActivate,
  ExecutionContext,
  Injectable,
  BadRequestException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import {
  SAAS_LIMITS_KEY,
  type SaasLimitsConfig,
} from './saas-limits.decorator';
import { BillingService } from './billing.service';

@Injectable()
export class SaasLimitsGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly billing: BillingService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const limits = this.reflector.getAllAndOverride<SaasLimitsConfig[]>(
      SAAS_LIMITS_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!limits || limits.length === 0) {
      return true;
    }

    for (const limit of limits) {
      switch (limit.type) {
        case 'MAX_USERS':
          await this.billing.assertCanCreateUser();
          break;
        case 'MAX_PROJECTS':
          await this.billing.assertCanCreateProject();
          break;
        case 'MAX_PDFS':
          await this.billing.assertCanGeneratePdfSlot();
          break;
        case 'MAX_STORAGE':
          if (typeof limit.sizeBytes !== 'number') {
            throw new BadRequestException(
              'Missing sizeBytes for storage limit check',
            );
          }
          await this.billing.assertCanGeneratePdf({
            sizeBytes: limit.sizeBytes,
          });
          break;
        case 'MAX_AI':
          await this.billing.assertCanRunAi({ credits: limit.credits });
          break;
      }
    }

    return true;
  }
}
