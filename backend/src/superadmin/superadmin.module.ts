import { Module } from '@nestjs/common';
import { SuperAdminController } from './superadmin.controller';
import { SuperAdminGuard } from './superadmin.guard';
import { SuperAdminPrismaService } from './superadmin-prisma.service';
import { SuperAdminService } from './superadmin.service';

@Module({
  controllers: [SuperAdminController],
  providers: [SuperAdminGuard, SuperAdminPrismaService, SuperAdminService],
})
export class SuperAdminModule {}
