import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RequestContextService } from '../request-context/request-context.service';
import { Prisma, SubscriptionStatus } from '@prisma/client';

function monthStartUtc(date: Date): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1, 0, 0, 0),
  );
}

@Injectable()
export class BillingService {
  private readonly logger = new Logger(BillingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly requestContext: RequestContextService,
  ) {}

  private async logOverage(params: {
    action: string;
    dataJson: Record<string, unknown>;
  }) {
    const ctx = this.requestContext.get();
    const companyId = ctx?.companyId;
    const actorUserId = ctx?.userId ?? null;

    this.logger.warn(
      `${params.action} ${JSON.stringify({ companyId, actorUserId, ...params.dataJson })}`,
    );

    if (!companyId) return;

    const prev = ctx?.allowEngineWrites;
    if (ctx) {
      this.requestContext.set({ allowEngineWrites: true });
    }
    try {
      await this.prisma.auditLog.create({
        data: {
          companyId,
          actorUserId,
          action: params.action,
          entityType: 'Company',
          entityId: companyId,
          dataJson: params.dataJson as Prisma.InputJsonValue,
        },
        select: { id: true },
      });
    } catch {
      this.logger.warn('Unable to persist overage audit log');
    } finally {
      if (ctx) {
        this.requestContext.set({ allowEngineWrites: prev });
      }
    }
  }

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
            maxPdfs: true,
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

  async assertCanGeneratePdfSlot() {
    await this.assertSubscriptionActive();

    const sub = await this.getActiveSubscriptionAndPlan();
    if (!sub) return;

    const maxPdfs = Number(sub.plan.maxPdfs ?? 0);
    if (!maxPdfs || maxPdfs <= 0) return;

    const companyId = this.getCompanyIdOrThrow();
    const periodStart = monthStartUtc(new Date());

    const row = await this.prisma.usageCounter.findUnique({
      where: { companyId_periodStart: { companyId, periodStart } },
      select: { pdfCount: true },
    });

    const usedPdfs = Number(row?.pdfCount ?? 0);
    if (usedPdfs + 1 > maxPdfs) {
      await this.logOverage({
        action: 'SAAS_LIMIT_PDFS_EXCEEDED',
        dataJson: {
          maxPdfs,
          usedPdfs,
          nextPdfs: usedPdfs + 1,
        },
      });
      throw new BadRequestException('PDF limit reached for current plan');
    }
  }

  async assertCanGeneratePdf(params: { sizeBytes: number }) {
    await this.assertSubscriptionActive();

    const sub = await this.getActiveSubscriptionAndPlan();
    if (!sub) return;

    const maxStorage = BigInt(sub.plan.maxStorage ?? 0);
    const maxPdfs = Number(sub.plan.maxPdfs ?? 0);

    const companyId = this.getCompanyIdOrThrow();
    const periodStart = monthStartUtc(new Date());

    const row = await this.prisma.usageCounter.findUnique({
      where: { companyId_periodStart: { companyId, periodStart } },
      select: { storageUsed: true, pdfCount: true },
    });

    const used = BigInt(row?.storageUsed ?? 0);
    const usedPdfs = Number(row?.pdfCount ?? 0);

    if (maxPdfs && maxPdfs > 0 && usedPdfs + 1 > maxPdfs) {
      await this.logOverage({
        action: 'SAAS_LIMIT_PDFS_EXCEEDED',
        dataJson: {
          maxPdfs,
          usedPdfs,
          nextPdfs: usedPdfs + 1,
        },
      });
      throw new BadRequestException('PDF limit reached for current plan');
    }

    if (!maxStorage || maxStorage <= BigInt(0)) return;
    const next = used + BigInt(params.sizeBytes);
    if (next > maxStorage) {
      await this.logOverage({
        action: 'SAAS_LIMIT_STORAGE_EXCEEDED',
        dataJson: {
          maxStorage: String(maxStorage),
          usedStorage: String(used),
          nextStorage: String(next),
          sizeBytes: params.sizeBytes,
        },
      });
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
      await this.logOverage({
        action: 'SAAS_LIMIT_USERS_EXCEEDED',
        dataJson: {
          maxUsers,
          activeUsers,
          nextUsers: activeUsers + 1,
        },
      });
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
      await this.logOverage({
        action: 'SAAS_LIMIT_PROJECTS_EXCEEDED',
        dataJson: {
          maxProjects,
          projects,
          nextProjects: projects + 1,
        },
      });
      throw new BadRequestException('Project limit reached for current plan');
    }
  }

  async assertCanRunAi(params?: { credits?: number }) {
    await this.assertSubscriptionActive();

    const sub = await this.getActiveSubscriptionAndPlan();
    if (!sub) return;

    const maxAI = Number(sub.plan.maxAI ?? 0);
    if (!maxAI || maxAI <= 0) return;

    const credits = Math.max(1, Number(params?.credits ?? 1));

    const companyId = this.getCompanyIdOrThrow();
    const periodStart = monthStartUtc(new Date());

    const row = await this.prisma.usageCounter.findUnique({
      where: { companyId_periodStart: { companyId, periodStart } },
      select: { aiRenders: true },
    });

    const used = Number(row?.aiRenders ?? 0);
    const next = used + credits;
    if (next > maxAI) {
      await this.logOverage({
        action: 'SAAS_LIMIT_AI_EXCEEDED',
        dataJson: {
          maxAI,
          usedAI: used,
          nextAI: next,
          credits,
        },
      });
      throw new BadRequestException('AI limit reached for current plan');
    }
  }

  async incrementAiRenders(params?: { credits?: number }) {
    const companyId = this.getCompanyIdOrThrow();
    const periodStart = monthStartUtc(new Date());
    const credits = Math.max(1, Number(params?.credits ?? 1));

    await this.prisma.usageCounter.upsert({
      where: { companyId_periodStart: { companyId, periodStart } },
      create: {
        companyId,
        periodStart,
        aiRenders: credits,
        projects: 0,
        storageUsed: BigInt(0),
        pdfCount: 0,
      },
      update: { aiRenders: { increment: credits } },
      select: { companyId: true },
    });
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
