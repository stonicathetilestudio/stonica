import { Global, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { CompanyScopeGuard } from '../auth/company-scope.guard';
import { PermissionsGuard } from '../auth/permissions.guard';

@Global()
@Module({
  providers: [
    CompanyScopeGuard,
    {
      provide: APP_GUARD,
      useClass: PermissionsGuard,
    },
  ],
  exports: [CompanyScopeGuard],
})
export class SecurityModule {}
