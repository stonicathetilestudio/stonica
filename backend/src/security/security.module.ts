import { Global, Module } from '@nestjs/common';
import { CompanyScopeGuard } from '../auth/company-scope.guard';

@Global()
@Module({
  providers: [CompanyScopeGuard],
  exports: [CompanyScopeGuard],
})
export class SecurityModule {}
