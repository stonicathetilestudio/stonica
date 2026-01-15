import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { CompanyStatus, Prisma } from '@prisma/client';
import { SuperAdminPrismaService } from './superadmin-prisma.service';

function monthStartUtc(date: Date): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1, 0, 0, 0),
  );
}

@Injectable()
export class SuperAdminService {
  constructor(private readonly prisma: SuperAdminPrismaService) {}

  private serializeBigInt(
    value: bigint | number | string | null | undefined,
  ): string {
    if (typeof value === 'bigint') return value.toString();
    if (typeof value === 'number') return String(value);
    if (typeof value === 'string') return value;
    return '0';
  }

  async createCompany(params: {
    companyName: string;
    companySlug: string;
    ownerEmail: string;
    ownerPassword: string;
  }) {
    const slug = params.companySlug.trim().toLowerCase();

    const existing = await this.prisma.company.findUnique({
      where: { slug },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException('Company slug already exists');
    }

    const passwordHash = await bcrypt.hash(params.ownerPassword, 12);

    const company = await this.prisma.$transaction(async (tx) => {
      const createdCompany = await tx.company.create({
        data: {
          name: params.companyName,
          slug,
          status: 'ACTIVE',
        },
        select: {
          id: true,
          name: true,
          slug: true,
          status: true,
          createdAt: true,
        },
      });

      const owner = await tx.user.create({
        data: {
          companyId: createdCompany.id,
          email: params.ownerEmail.toLowerCase(),
          passwordHash,
          role: 'OWNER',
          isActive: true,
        },
        select: {
          id: true,
          email: true,
          role: true,
          companyId: true,
          createdAt: true,
        },
      });

      await tx.auditLog.create({
        data: {
          companyId: createdCompany.id,
          actorUserId: null,
          action: 'SUPERADMIN_COMPANY_CREATED',
          entityType: 'Company',
          entityId: createdCompany.id,
          dataJson: {
            companySlug: createdCompany.slug,
            ownerUserId: owner.id,
          },
        },
      });

      return { createdCompany, owner };
    });

    return {
      company: company.createdCompany,
      owner: company.owner,
      next: {
        recommend: 'Assign a plan using POST /superadmin/companies/:id/plan',
      },
    };
  }

  async listCompanies() {
    type CompanyRow = Prisma.CompanyGetPayload<{
      select: {
        id: true;
        name: true;
        slug: true;
        status: true;
        createdAt: true;
        subscriptions: {
          orderBy: { startDate: 'desc' };
          take: 1;
          select: {
            id: true;
            status: true;
            startDate: true;
            plan: {
              select: {
                id: true;
                name: true;
                maxUsers: true;
                maxProjects: true;
                maxAI: true;
                maxStorage: true;
                visualizerEnabled: true;
              };
            };
          };
        };
      };
    }>;

    type CompanyListResponse = {
      id: string;
      name: string;
      slug: string;
      status: CompanyStatus;
      createdAt: Date;
      subscription: {
        id: string;
        status: string;
        startDate: Date;
        plan: {
          id: string;
          name: string;
          maxUsers: number;
          maxProjects: number;
          maxAI: number;
          maxStorage: string;
          visualizerEnabled: boolean;
        };
      } | null;
    };

    const companies: CompanyRow[] = await this.prisma.company.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
        createdAt: true,
        subscriptions: {
          orderBy: { startDate: 'desc' },
          take: 1,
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
        },
      },
    });

    const result: CompanyListResponse[] = companies.map((c) => {
      const sub = c.subscriptions[0] ?? null;

      return {
        id: c.id,
        name: c.name,
        slug: c.slug,
        status: c.status,
        createdAt: c.createdAt,
        subscription:
          sub === null
            ? null
            : {
                id: sub.id,
                status: sub.status,
                startDate: sub.startDate,
                plan: {
                  id: sub.plan.id,
                  name: sub.plan.name,
                  maxUsers: sub.plan.maxUsers,
                  maxProjects: sub.plan.maxProjects,
                  maxAI: sub.plan.maxAI,
                  maxStorage: this.serializeBigInt(sub.plan.maxStorage),
                  visualizerEnabled: sub.plan.visualizerEnabled,
                },
              },
      };
    });

    return result;
  }

  async setCompanyStatus(params: { companyId: string; status: string }) {
    try {
      const allowed = new Set<string>(Object.values(CompanyStatus));
      if (!allowed.has(params.status)) {
        throw new BadRequestException('Invalid company status');
      }

      const updated = await this.prisma.company.update({
        where: { id: params.companyId },
        data: { status: params.status as CompanyStatus },
        select: { id: true, status: true },
      });

      await this.prisma.auditLog.create({
        data: {
          companyId: updated.id,
          actorUserId: null,
          action: 'SUPERADMIN_COMPANY_STATUS_CHANGED',
          entityType: 'Company',
          entityId: updated.id,
          dataJson: { status: updated.status },
        },
      });

      return updated;
    } catch {
      throw new BadRequestException('Unable to update company status');
    }
  }

  async assignPlan(params: {
    companyId: string;
    planName: 'FREE' | 'PRO' | 'ENTERPRISE';
    status?: 'ACTIVE' | 'PAUSED' | 'CANCELLED';
  }) {
    const company = await this.prisma.company.findUnique({
      where: { id: params.companyId },
      select: { id: true },
    });
    if (!company) {
      throw new BadRequestException('Company not found');
    }

    const plan = await this.prisma.plan.upsert({
      where: { name: params.planName },
      create: {
        name: params.planName,
        maxUsers: 0,
        maxProjects: 0,
        maxAI: 0,
        maxStorage: BigInt(0),
        maxPdfs: 0,
        visualizerEnabled: false,
      },
      update: {},
      select: { id: true, name: true },
    });

    const startDate = new Date();
    const status = params.status ?? 'ACTIVE';

    const subscription = await this.prisma.companySubscription.create({
      data: {
        companyId: params.companyId,
        planId: plan.id,
        status,
        startDate,
      },
      select: {
        id: true,
        companyId: true,
        status: true,
        startDate: true,
        plan: { select: { id: true, name: true } },
      },
    });

    await this.prisma.auditLog.create({
      data: {
        companyId: params.companyId,
        actorUserId: null,
        action: 'SUPERADMIN_COMPANY_PLAN_ASSIGNED',
        entityType: 'CompanySubscription',
        entityId: subscription.id,
        dataJson: {
          planName: plan.name,
          status: subscription.status,
          startDate: subscription.startDate.toISOString(),
        },
      },
    });

    const periodStart = monthStartUtc(startDate);

    await this.prisma.usageCounter.upsert({
      where: {
        companyId_periodStart: { companyId: params.companyId, periodStart },
      },
      create: {
        companyId: params.companyId,
        periodStart,
        aiRenders: 0,
        projects: 0,
        storageUsed: BigInt(0),
        pdfCount: 0,
      },
      update: {},
      select: { companyId: true },
    });

    return subscription;
  }

  async getUsage(params?: { periodStartIso?: string }) {
    const periodStart = (() => {
      if (params?.periodStartIso) {
        const dt = new Date(params.periodStartIso);
        if (!Number.isNaN(dt.getTime())) return monthStartUtc(dt);
      }
      return monthStartUtc(new Date());
    })();

    type CompanyUsageRow = Prisma.CompanyGetPayload<{
      select: {
        id: true;
        name: true;
        slug: true;
        status: true;
        subscriptions: {
          orderBy: { startDate: 'desc' };
          take: 1;
          select: {
            status: true;
            startDate: true;
            plan: {
              select: {
                name: true;
                maxUsers: true;
                maxProjects: true;
                maxAI: true;
                maxStorage: true;
                visualizerEnabled: true;
              };
            };
          };
        };
      };
    }>;

    const [companies, counters] = await Promise.all([
      this.prisma.company.findMany({
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          slug: true,
          status: true,
          subscriptions: {
            orderBy: { startDate: 'desc' },
            take: 1,
            select: {
              status: true,
              startDate: true,
              plan: {
                select: {
                  name: true,
                  maxUsers: true,
                  maxProjects: true,
                  maxAI: true,
                  maxStorage: true,
                  visualizerEnabled: true,
                },
              },
            },
          },
        },
      }),
      this.prisma.usageCounter.findMany({
        where: { periodStart },
        select: {
          companyId: true,
          periodStart: true,
          aiRenders: true,
          projects: true,
          storageUsed: true,
          pdfCount: true,
          updatedAt: true,
        },
      }),
    ]);

    type CounterRow = Prisma.UsageCounterGetPayload<{
      select: {
        companyId: true;
        periodStart: true;
        aiRenders: true;
        projects: true;
        storageUsed: true;
        pdfCount: true;
        updatedAt: true;
      };
    }>;

    const byCompany = new Map<string, CounterRow>();
    for (const c of counters) byCompany.set(c.companyId, c);

    const typedCompanies = companies as CompanyUsageRow[];

    return {
      periodStart: periodStart.toISOString(),
      companies: typedCompanies.map((c) => {
        const counter = byCompany.get(c.id) ?? {
          companyId: c.id,
          periodStart,
          aiRenders: 0,
          projects: 0,
          storageUsed: BigInt(0),
          pdfCount: 0,
          updatedAt: undefined,
        };

        const sub = c.subscriptions[0] ?? null;
        const subscription =
          sub === null
            ? null
            : {
                status: sub.status,
                startDate: sub.startDate,
                plan: {
                  name: sub.plan.name,
                  maxUsers: sub.plan.maxUsers,
                  maxProjects: sub.plan.maxProjects,
                  maxAI: sub.plan.maxAI,
                  maxStorage: this.serializeBigInt(sub.plan.maxStorage),
                  visualizerEnabled: sub.plan.visualizerEnabled,
                },
              };

        return {
          company: {
            id: c.id,
            name: c.name,
            slug: c.slug,
            status: c.status,
          },
          subscription,
          usage: {
            aiRenders: Number(counter.aiRenders ?? 0),
            projects: Number(counter.projects ?? 0),
            storageUsed: String(counter.storageUsed ?? 0),
            pdfCount: Number(counter.pdfCount ?? 0),
            updatedAt:
              counter.updatedAt instanceof Date
                ? counter.updatedAt.toISOString()
                : undefined,
          },
        };
      }),
    };
  }
}
