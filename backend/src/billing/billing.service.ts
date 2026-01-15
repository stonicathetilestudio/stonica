import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RequestContextService } from '../request-context/request-context.service';
import { SubscriptionStatus } from '@prisma/client';

function monthStartUtc(date: Date): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1, 0, 0, 0),
  );
}

@Injectable()
export class BillingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly requestContext: RequestContextService,
  ) {}

  private getCompanyIdOrThrow(): string {
    const ctx = this.requestContext.get();
    if (!ctx?.companyId) {
      throw new InternalServerErrorException('Missing company context');
    }
    return ctx.companyId;
  }

  async getActiveSubscriptionAndPlan() {
    const companyId = this.getCompanyIdOrThrow();

    const sub = await this.prisma.companySubscription.findFirst({
      where: { companyId },
      orderBy: { startDate: 'desc' },
      select: {
        id: true,
        status: true,
        startDate: true,
        plan: {
          select: {
            id: true,
            name: true,
            maxUsers: true,
            maxProjects: true,
            maxAI: true,
            maxStorage: true,
            visualizerEnabled: true,
          },
        },
      },
    });

    if (!sub) {
      return null;
    }

    return sub;
  }

  async assertSubscriptionActive() {
    const sub = await this.getActiveSubscriptionAndPlan();
    if (!sub) {
      throw new ForbiddenException('No subscription assigned');
    }

    if (sub.status !== SubscriptionStatus.ACTIVE) {
      throw new ForbiddenException('Subscription is not active');
    }
  }

  async assertCanGeneratePdf(params: { sizeBytes: number }) {
    await this.assertSubscriptionActive();

    const sub = await this.getActiveSubscriptionAndPlan();
    if (!sub) return;

    const maxStorage = BigInt(sub.plan.maxStorage ?? 0);
    if (!maxStorage || maxStorage <= BigInt(0)) return;

    const companyId = this.getCompanyIdOrThrow();
    const periodStart = monthStartUtc(new Date());

    const row = await this.prisma.usageCounter.findUnique({
      where: { companyId_periodStart: { companyId, periodStart } },
      select: { storageUsed: true },
    });

    const used = BigInt(row?.storageUsed ?? 0);
    const next = used + BigInt(params.sizeBytes);
    if (next > maxStorage) {
      throw new BadRequestException('Storage limit reached for current plan');
    }
  }

  async assertCanCreateUser() {
    await this.assertSubscriptionActive();

    const sub = await this.getActiveSubscriptionAndPlan();
    if (!sub) return;

    const maxUsers = Number(sub.plan.maxUsers ?? 0);
    if (!maxUsers || maxUsers <= 0) return;

    const companyId = this.getCompanyIdOrThrow();

    const activeUsers = await this.prisma.user.count({
      where: { companyId, isActive: true },
    });

    if (activeUsers >= maxUsers) {
      throw new BadRequestException('User limit reached for current plan');
    }
  }

  async assertCanCreateProject() {
    await this.assertSubscriptionActive();

    const sub = await this.getActiveSubscriptionAndPlan();
    if (!sub) return;

    const maxProjects = Number(sub.plan.maxProjects ?? 0);
    if (!maxProjects || maxProjects <= 0) return;

    const companyId = this.getCompanyIdOrThrow();

    const projects = await this.prisma.project.count({
      where: { companyId },
    });

    if (projects >= maxProjects) {
      throw new BadRequestException('Project limit reached for current plan');
    }
  }

  async incrementProjectsCreated() {
    const companyId = this.getCompanyIdOrThrow();
    const periodStart = monthStartUtc(new Date());

    await this.prisma.usageCounter.upsert({
      where: { companyId_periodStart: { companyId, periodStart } },
      create: {
        companyId,
        periodStart,
        aiRenders: 0,
        projects: 1,
        storageUsed: BigInt(0),
        pdfCount: 0,
      },
      update: { projects: { increment: 1 } },
      select: { companyId: true },
    });
  }

  async incrementPdfGenerated(params: { sizeBytes: number }) {
    const companyId = this.getCompanyIdOrThrow();
    const periodStart = monthStartUtc(new Date());

    await this.prisma.usageCounter.upsert({
      where: { companyId_periodStart: { companyId, periodStart } },
      create: {
        companyId,
        periodStart,
        aiRenders: 0,
        projects: 0,
        storageUsed: BigInt(params.sizeBytes),
        pdfCount: 1,
      },
      update: {
        pdfCount: { increment: 1 },
        storageUsed: { increment: BigInt(params.sizeBytes) },
      },
      select: { companyId: true },
    });
  }
}
