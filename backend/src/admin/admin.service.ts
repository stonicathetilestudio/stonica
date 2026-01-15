import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { RequestContextService } from '../request-context/request-context.service';

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly requestContext: RequestContextService,
  ) {}

  async getDashboard() {
    const companyId = this.getCompanyIdOrThrow();

    const [
      userCount,
      tileCount,
      projectCount,
      estimateCount,
      pdfCount,
      recentProjects,
      recentEstimates,
    ] = await Promise.all([
      this.prisma.user.count({ where: { companyId } }),
      this.prisma.tile.count({ where: { companyId } }),
      this.prisma.project.count({ where: { companyId } }),
      this.prisma.estimateRun.count({ where: { companyId } }),
      this.prisma.versionPdf.count({ where: { companyId } }),
      this.prisma.project.findMany({
        where: { companyId },
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: { id: true, clientName: true, status: true, createdAt: true },
      }),
      this.prisma.estimateRun.findMany({
        where: { companyId },
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: {
          id: true,
          projectId: true,
          status: true,
          confidenceScore: true,
          pattern: true,
          versionCreatedAt: true,
          createdAt: true,
          project: { select: { id: true, clientName: true } },
        },
      }),
    ]);

    return {
      counts: {
        users: userCount,
        tiles: tileCount,
        projects: projectCount,
        estimates: estimateCount,
        pdfs: pdfCount,
      },
      recent: {
        projects: recentProjects,
        estimates: recentEstimates,
      },
    };
  }

  async listUsers() {
    const companyId = this.getCompanyIdOrThrow();

    type UserRow = Prisma.UserGetPayload<{
      select: {
        id: true;
        email: true;
        name: true;
        role: true;
        isActive: true;
        createdAt: true;
        permissions: { select: { permission: true; createdAt: true } };
      };
    }>;

    const users: UserRow[] = await this.prisma.user.findMany({
      where: { companyId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
        createdAt: true,
        permissions: { select: { permission: true, createdAt: true } },
      },
    });

    return users.map((u) => ({
      ...u,
      permissions: (u.permissions ?? []).map((p) => p.permission),
    }));
  }

  async listProjects() {
    const companyId = this.getCompanyIdOrThrow();
    return this.prisma.project.findMany({
      where: { companyId },
      orderBy: { createdAt: 'desc' },
      select: { id: true, clientName: true, status: true, createdAt: true },
    });
  }

  async listEstimates() {
    const companyId = this.getCompanyIdOrThrow();

    return this.prisma.estimateRun.findMany({
      where: { companyId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        projectId: true,
        status: true,
        confidenceScore: true,
        pattern: true,
        versionCreatedAt: true,
        createdAt: true,
        project: { select: { id: true, clientName: true } },
        requestedByUser: {
          select: { id: true, email: true, name: true, role: true },
        },
      },
    });
  }

  async listTiles() {
    const companyId = this.getCompanyIdOrThrow();

    return this.prisma.tile.findMany({
      where: { companyId },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        type: true,
        brand: true,
        collection: true,
        finish: true,
        sizes: {
          orderBy: { id: 'desc' },
          select: {
            id: true,
            width: true,
            height: true,
            coverage: true,
            unitsPerBox: true,
            coveragePerBox: true,
            minOrderBoxes: true,
            stock: { select: { availableUnits: true } },
            prices: {
              orderBy: { createdAt: 'desc' },
              take: 1,
              select: {
                id: true,
                pricePerUnit: true,
                pricingUnit: true,
                createdAt: true,
              },
            },
          },
        },
      },
    });
  }

  async listStock() {
    const companyId = this.getCompanyIdOrThrow();

    return this.prisma.tileSize.findMany({
      where: { companyId },
      orderBy: { id: 'desc' },
      select: {
        id: true,
        tileId: true,
        width: true,
        height: true,
        coverage: true,
        unitsPerBox: true,
        coveragePerBox: true,
        minOrderBoxes: true,
        tile: {
          select: {
            id: true,
            name: true,
            type: true,
            brand: true,
            collection: true,
            finish: true,
          },
        },
        stock: { select: { availableUnits: true } },
        prices: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: {
            id: true,
            pricePerUnit: true,
            pricingUnit: true,
            createdAt: true,
          },
        },
        batches: {
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            batchCode: true,
            shadeCode: true,
            createdAt: true,
            stock: { select: { availableUnits: true } },
          },
        },
      },
    });
  }

  private getCompanyIdOrThrow(): string {
    const ctx = this.requestContext.get();
    if (!ctx?.companyId) {
      throw new BadRequestException('Missing company context');
    }
    return ctx.companyId;
  }
}
