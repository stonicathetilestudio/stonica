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

  private parseDateOrThrow(value: string, fieldName: string): Date {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) {
      throw new BadRequestException(`Invalid ${fieldName}`);
    }
    return d;
  }

  private parseRange(params: { from?: string; to?: string }): {
    from?: Date;
    to?: Date;
  } {
    const from = params.from
      ? this.parseDateOrThrow(params.from, 'from')
      : undefined;
    const to = params.to ? this.parseDateOrThrow(params.to, 'to') : undefined;
    if (from && to && from > to) {
      throw new BadRequestException('Invalid range: from must be <= to');
    }
    return { from, to };
  }

  private isPlainObject(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }

  private formatDay(d: Date): string {
    const yyyy = d.getUTCFullYear();
    const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(d.getUTCDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  private extractHumanTotalsFromSnapshot(snapshotJson: unknown): {
    total: number | null;
    tileCost: number | null;
    labour: number | null;
    transport: number | null;
    tax: number | null;
    currency: string | null;
  } {
    if (!this.isPlainObject(snapshotJson)) {
      return {
        total: null,
        tileCost: null,
        labour: null,
        transport: null,
        tax: null,
        currency: null,
      };
    }

    const output = snapshotJson.output;
    if (!this.isPlainObject(output)) {
      return {
        total: null,
        tileCost: null,
        labour: null,
        transport: null,
        tax: null,
        currency: null,
      };
    }
    const human = output.humanReadable;
    if (!this.isPlainObject(human)) {
      return {
        total: null,
        tileCost: null,
        labour: null,
        transport: null,
        tax: null,
        currency: null,
      };
    }
    const totals = human.totals;
    if (!this.isPlainObject(totals)) {
      return {
        total: null,
        tileCost: null,
        labour: null,
        transport: null,
        tax: null,
        currency: null,
      };
    }

    const currency = (() => {
      const rooms = human.rooms;
      if (!Array.isArray(rooms) || rooms.length === 0) return null;
      for (const r of rooms) {
        if (!this.isPlainObject(r)) continue;
        const surfaces = r.surfaces;
        if (!Array.isArray(surfaces)) continue;
        for (const s of surfaces) {
          if (!this.isPlainObject(s)) continue;
          const tiles = s.tiles;
          if (!Array.isArray(tiles)) continue;
          for (const t of tiles) {
            if (!this.isPlainObject(t)) continue;
            if (typeof t.currency === 'string') return t.currency;
          }
        }
      }
      return null;
    })();

    return {
      total: typeof totals.total === 'number' ? totals.total : null,
      tileCost: typeof totals.tileCost === 'number' ? totals.tileCost : null,
      labour: typeof totals.labour === 'number' ? totals.labour : null,
      transport: typeof totals.transport === 'number' ? totals.transport : null,
      tax: typeof totals.tax === 'number' ? totals.tax : null,
      currency,
    };
  }

  async getSalesReport(params: { from?: string; to?: string }) {
    const companyId = this.getCompanyIdOrThrow();
    const range = this.parseRange(params);

    const where: Prisma.VersionPdfWhereInput = {
      companyId,
      ...(range.from || range.to
        ? {
            createdAt: {
              ...(range.from ? { gte: range.from } : {}),
              ...(range.to ? { lte: range.to } : {}),
            },
          }
        : {}),
    };

    type PdfRow = Prisma.VersionPdfGetPayload<{
      select: {
        id: true;
        projectId: true;
        versionCreatedAt: true;
        sizeBytes: true;
        createdAt: true;
        version: { select: { snapshotJson: true } };
      };
    }>;

    const pdfs: PdfRow[] = await this.prisma.versionPdf.findMany({
      where,
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        projectId: true,
        versionCreatedAt: true,
        sizeBytes: true,
        createdAt: true,
        version: { select: { snapshotJson: true } },
      },
    });

    const totalsByCurrency = new Map<string, number>();
    const countByCurrency = new Map<string, number>();
    const totalsByDay = new Map<
      string,
      { count: number; totalsByCurrency: Record<string, number> }
    >();

    for (const p of pdfs) {
      const extracted = this.extractHumanTotalsFromSnapshot(
        p.version.snapshotJson,
      );
      const currency = extracted.currency ?? 'UNKNOWN';
      const total = extracted.total ?? 0;

      totalsByCurrency.set(
        currency,
        (totalsByCurrency.get(currency) ?? 0) + total,
      );
      countByCurrency.set(currency, (countByCurrency.get(currency) ?? 0) + 1);

      const day = this.formatDay(p.createdAt);
      const prev = totalsByDay.get(day) ?? { count: 0, totalsByCurrency: {} };
      prev.count += 1;
      prev.totalsByCurrency[currency] =
        (prev.totalsByCurrency[currency] ?? 0) + total;
      totalsByDay.set(day, prev);
    }

    return {
      range: {
        from: range.from ? range.from.toISOString() : null,
        to: range.to ? range.to.toISOString() : null,
      },
      pdfCount: pdfs.length,
      revenueByCurrency: Object.fromEntries(totalsByCurrency.entries()),
      pdfCountByCurrency: Object.fromEntries(countByCurrency.entries()),
      byDay: Array.from(totalsByDay.entries()).map(([day, v]) => ({
        day,
        pdfCount: v.count,
        revenueByCurrency: v.totalsByCurrency,
      })),
    };
  }

  async getTileUsageReport(params: { from?: string; to?: string }) {
    const companyId = this.getCompanyIdOrThrow();
    const range = this.parseRange(params);

    const where: Prisma.VersionWhereInput = {
      companyId,
      ...(range.from || range.to
        ? {
            createdAt: {
              ...(range.from ? { gte: range.from } : {}),
              ...(range.to ? { lte: range.to } : {}),
            },
          }
        : {}),
    };

    type VersionRow = Prisma.VersionGetPayload<{
      select: { projectId: true; createdAt: true; snapshotJson: true };
    }>;

    const versions: VersionRow[] = await this.prisma.version.findMany({
      where,
      orderBy: { createdAt: 'asc' },
      select: { projectId: true, createdAt: true, snapshotJson: true },
    });

    const byTileSizeId = new Map<
      string,
      { requiredUnits: number; procurementUnits: number; requiredBoxes: number }
    >();
    const tileSizeIds = new Set<string>();

    for (const v of versions) {
      const snap = v.snapshotJson;
      if (!this.isPlainObject(snap)) continue;
      const lockedInventory = snap.lockedInventory;
      if (!this.isPlainObject(lockedInventory)) continue;

      const requiredUnitsByTileSizeId =
        lockedInventory.requiredUnitsByTileSizeId;
      const procurementUnitsByTileSizeId =
        lockedInventory.procurementUnitsByTileSizeId;
      const requiredBoxesByTileSizeId =
        lockedInventory.requiredBoxesByTileSizeId;

      const requiredUnits = this.isPlainObject(requiredUnitsByTileSizeId)
        ? requiredUnitsByTileSizeId
        : {};
      const procurementUnits = this.isPlainObject(procurementUnitsByTileSizeId)
        ? procurementUnitsByTileSizeId
        : {};
      const requiredBoxes = this.isPlainObject(requiredBoxesByTileSizeId)
        ? requiredBoxesByTileSizeId
        : {};

      for (const [tileSizeId, rawUnits] of Object.entries(requiredUnits)) {
        if (typeof rawUnits !== 'number') continue;
        tileSizeIds.add(tileSizeId);
        const prev = byTileSizeId.get(tileSizeId) ?? {
          requiredUnits: 0,
          procurementUnits: 0,
          requiredBoxes: 0,
        };
        prev.requiredUnits += rawUnits;
        byTileSizeId.set(tileSizeId, prev);
      }

      for (const [tileSizeId, rawUnits] of Object.entries(procurementUnits)) {
        if (typeof rawUnits !== 'number') continue;
        tileSizeIds.add(tileSizeId);
        const prev = byTileSizeId.get(tileSizeId) ?? {
          requiredUnits: 0,
          procurementUnits: 0,
          requiredBoxes: 0,
        };
        prev.procurementUnits += rawUnits;
        byTileSizeId.set(tileSizeId, prev);
      }

      for (const [tileSizeId, rawBoxes] of Object.entries(requiredBoxes)) {
        if (typeof rawBoxes !== 'number') continue;
        tileSizeIds.add(tileSizeId);
        const prev = byTileSizeId.get(tileSizeId) ?? {
          requiredUnits: 0,
          procurementUnits: 0,
          requiredBoxes: 0,
        };
        prev.requiredBoxes += rawBoxes;
        byTileSizeId.set(tileSizeId, prev);
      }
    }

    const tileSizes = await this.prisma.tileSize.findMany({
      where: { companyId, id: { in: Array.from(tileSizeIds) } },
      select: {
        id: true,
        width: true,
        height: true,
        tile: { select: { id: true, name: true, type: true } },
      },
    });
    const tileSizeMeta = new Map(
      tileSizes.map((t) => [
        t.id,
        {
          tileId: t.tile.id,
          tileName: t.tile.name,
          tileType: t.tile.type,
          width: Number(t.width),
          height: Number(t.height),
        },
      ]),
    );

    return {
      range: {
        from: range.from ? range.from.toISOString() : null,
        to: range.to ? range.to.toISOString() : null,
      },
      versionCount: versions.length,
      byTileSize: Array.from(byTileSizeId.entries()).map(([tileSizeId, v]) => ({
        tileSizeId,
        ...(tileSizeMeta.get(tileSizeId) ?? {
          tileId: null,
          tileName: null,
          tileType: null,
          width: null,
          height: null,
        }),
        requiredUnits: v.requiredUnits,
        procurementUnits: v.procurementUnits,
        requiredBoxes: v.requiredBoxes,
      })),
    };
  }

  async getStockReport(params: { from?: string; to?: string }) {
    const companyId = this.getCompanyIdOrThrow();
    const range = this.parseRange(params);
    const now = new Date();

    const reservationWhere: Prisma.InventoryReservationWhereInput = {
      companyId,
      status: 'ACTIVE',
      expiresAt: { gt: now },
      ...(range.from || range.to
        ? {
            createdAt: {
              ...(range.from ? { gte: range.from } : {}),
              ...(range.to ? { lte: range.to } : {}),
            },
          }
        : {}),
    };

    type ReservedRow = Prisma.InventoryReservationItemGetPayload<{
      select: { tileSizeId: true; tileBatchId: true; units: true };
    }>;

    const reservedItems: ReservedRow[] =
      await this.prisma.inventoryReservationItem.findMany({
        where: {
          companyId,
          reservation: reservationWhere,
        },
        select: { tileSizeId: true, tileBatchId: true, units: true },
      });

    const reservedByTileSizeId = new Map<string, number>();
    const reservedByTileBatchId = new Map<string, number>();
    for (const i of reservedItems) {
      reservedByTileSizeId.set(
        i.tileSizeId,
        (reservedByTileSizeId.get(i.tileSizeId) ?? 0) + i.units,
      );
      if (i.tileBatchId) {
        reservedByTileBatchId.set(
          i.tileBatchId,
          (reservedByTileBatchId.get(i.tileBatchId) ?? 0) + i.units,
        );
      }
    }

    const tileSizes = await this.prisma.tileSize.findMany({
      where: { companyId },
      orderBy: { id: 'desc' },
      select: {
        id: true,
        tileId: true,
        width: true,
        height: true,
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

    return {
      range: {
        from: range.from ? range.from.toISOString() : null,
        to: range.to ? range.to.toISOString() : null,
      },
      asOf: now.toISOString(),
      reserved: {
        reservationCount: new Set(
          reservedItems.map(
            (i) => `${i.tileSizeId}:${i.tileBatchId ?? 'NONE'}`,
          ),
        ).size,
        reservedUnitsTotal: reservedItems.reduce((sum, i) => sum + i.units, 0),
      },
      items: tileSizes.map((ts) => {
        const onHand = ts.stock?.availableUnits ?? 0;
        const reserved = reservedByTileSizeId.get(ts.id) ?? 0;
        const effective = Math.max(0, onHand - reserved);
        return {
          tileSizeId: ts.id,
          tile: ts.tile,
          width: ts.width,
          height: ts.height,
          unitsPerBox: ts.unitsPerBox,
          coveragePerBox: ts.coveragePerBox,
          minOrderBoxes: ts.minOrderBoxes,
          stock: {
            onHandUnits: onHand,
            reservedUnits: reserved,
            availableUnits: effective,
          },
          batches: (ts.batches ?? []).map((b) => {
            const batchOnHand = b.stock?.availableUnits ?? 0;
            const batchReserved = reservedByTileBatchId.get(b.id) ?? 0;
            return {
              id: b.id,
              batchCode: b.batchCode,
              shadeCode: b.shadeCode,
              createdAt: b.createdAt.toISOString(),
              stock: {
                onHandUnits: batchOnHand,
                reservedUnits: batchReserved,
                availableUnits: Math.max(0, batchOnHand - batchReserved),
              },
            };
          }),
        };
      }),
    };
  }

  async getConversionReport(params: { from?: string; to?: string }) {
    const companyId = this.getCompanyIdOrThrow();
    const range = this.parseRange(params);

    const projectWhere: Prisma.ProjectWhereInput = {
      companyId,
      ...(range.from || range.to
        ? {
            createdAt: {
              ...(range.from ? { gte: range.from } : {}),
              ...(range.to ? { lte: range.to } : {}),
            },
          }
        : {}),
    };

    const projects = await this.prisma.project.findMany({
      where: projectWhere,
      select: { id: true },
    });
    const projectIds = projects.map((p) => p.id);
    const projectIdSet = new Set(projectIds);

    const estimateRuns = await this.prisma.estimateRun.findMany({
      where: {
        companyId,
        projectId: { in: projectIds },
        status: 'SUCCESS',
      },
      select: { projectId: true, id: true },
      distinct: ['projectId'],
    });
    const projectsWithSuccessfulEstimate = new Set(
      estimateRuns.map((r) => r.projectId),
    );

    const pdfs = await this.prisma.versionPdf.findMany({
      where: {
        companyId,
        projectId: { in: projectIds },
      },
      select: { projectId: true },
      distinct: ['projectId'],
    });
    const projectsWithPdf = new Set(pdfs.map((p) => p.projectId));

    const reservations = await this.prisma.inventoryReservation.findMany({
      where: {
        companyId,
        projectId: { in: projectIds },
      },
      select: { projectId: true },
      distinct: ['projectId'],
    });
    const projectsWithReservation = new Set(
      reservations.map((r) => r.projectId),
    );

    const funnel = {
      projects: projectIdSet.size,
      projectsWithSuccessfulEstimate: projectsWithSuccessfulEstimate.size,
      projectsWithPdf: projectsWithPdf.size,
      projectsWithReservation: projectsWithReservation.size,
    };

    const rate = (num: number, den: number): number | null =>
      den > 0 ? num / den : null;

    return {
      range: {
        from: range.from ? range.from.toISOString() : null,
        to: range.to ? range.to.toISOString() : null,
      },
      funnel,
      conversionRates: {
        projectToEstimate: rate(
          funnel.projectsWithSuccessfulEstimate,
          funnel.projects,
        ),
        estimateToPdf: rate(
          funnel.projectsWithPdf,
          funnel.projectsWithSuccessfulEstimate,
        ),
        pdfToReservation: rate(
          funnel.projectsWithReservation,
          funnel.projectsWithPdf,
        ),
        projectToReservation: rate(
          funnel.projectsWithReservation,
          funnel.projects,
        ),
      },
    };
  }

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
