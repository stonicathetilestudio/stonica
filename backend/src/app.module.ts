import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { validateEnv } from './config/env';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { RequestContextModule } from './request-context/request-context.module';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { HealthModule } from './health/health.module';
import { EstimatesModule } from './estimates/estimates.module';
import { QuotationsModule } from './quotations/quotations.module';
import { SecurityModule } from './security/security.module';
import { EnginePersistenceModule } from './engine/engine-persistence.module';
import { TilesModule } from './tiles/tiles.module';
import { ProjectsModule } from './projects/projects.module';
import { ReservationsModule } from './reservations/reservations.module';
import { UsersModule } from './users/users.module';
import { SuperAdminModule } from './superadmin/superadmin.module';
import { BillingModule } from './billing/billing.module';
import { AdminModule } from './admin/admin.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
    }),
    SecurityModule,
    EnginePersistenceModule,
    RequestContextModule,
    PrismaModule,
    AuthModule,
    HealthModule,
    EstimatesModule,
    QuotationsModule,
    TilesModule,
    ProjectsModule,
    ReservationsModule,
    UsersModule,
    BillingModule,
    SuperAdminModule,
    AdminModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
