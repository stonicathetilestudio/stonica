import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { RequestContextService } from '../request-context/request-context.service';
import { CreateReservationDto } from './dto/create-reservation.dto';

@Injectable()
export class ReservationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly requestContext: RequestContextService,
  ) {}

  async create(dto: CreateReservationDto) {
    const ctx = this.requestContext.get();
    if (!ctx?.companyId) {
      throw new InternalServerErrorException('Missing company context');
    }

    const companyId = ctx.companyId;
    const requestedByUserId = ctx.userId ?? null;

    const expiresAt = new Date(dto.expiresAt);
    if (Number.isNaN(expiresAt.getTime())) {
      throw new BadRequestException('Invalid expiresAt');
    }

    if (!Array.isArray(dto.items) || dto.items.length === 0) {
      throw new BadRequestException('Reservation items required');
    }

    // Validate estimate run scope if provided
    if (dto.estimateRunId) {
      const run = await this.prisma.estimateRun.findUnique({
        where: { companyId_id: { companyId, id: dto.estimateRunId } },
        select: { id: true, projectId: true },
      });
      if (!run) throw new BadRequestException('Estimate run not found');
      if (run.projectId !== dto.projectId) {
        throw new BadRequestException('Estimate run project mismatch');
      }
    }

    // Validate batches match tile sizes
    for (const item of dto.items) {
      if (!item.tileBatchId) continue;

      type BatchRow = Prisma.TileBatchGetPayload<{
        select: { id: true; tileSizeId: true };
      }>;

      const batch: BatchRow | null = await this.prisma.tileBatch.findUnique({
        where: { companyId_id: { companyId, id: item.tileBatchId } },
        select: { id: true, tileSizeId: true },
      });
      if (!batch) {
        throw new BadRequestException('Tile batch not found');
      }
      if (batch.tileSizeId !== item.tileSizeId) {
        throw new BadRequestException('Tile batch does not match tile size');
      }
    }

    const requestedUnitsByTileSizeId = new Map<string, number>();
    const requestedUnitsByTileBatchId = new Map<string, number>();
    for (const item of dto.items) {
      requestedUnitsByTileSizeId.set(
        item.tileSizeId,
        (requestedUnitsByTileSizeId.get(item.tileSizeId) ?? 0) + item.units,
      );
      if (item.tileBatchId) {
        requestedUnitsByTileBatchId.set(
          item.tileBatchId,
          (requestedUnitsByTileBatchId.get(item.tileBatchId) ?? 0) + item.units,
        );
      }
    }
    const tileBatchIds = Array.from(requestedUnitsByTileBatchId.keys());

    // Only enforce tile-size stock for items WITHOUT a batch.
    const tileSizeIdsNeedingTileSizeStockCheck = Array.from(
      new Set(dto.items.filter((i) => !i.tileBatchId).map((i) => i.tileSizeId)),
    );

    // Compute active reserved units for only relevant ids
    const now = new Date();

    type ReservedItemRow = Prisma.InventoryReservationItemGetPayload<{
      select: { tileSizeId: true; tileBatchId: true; units: true };
    }>;

    const activeReservedItems: ReservedItemRow[] =
      await this.prisma.inventoryReservationItem.findMany({
        where: {
          companyId,
          OR: [
            { tileSizeId: { in: tileSizeIdsNeedingTileSizeStockCheck } },
            { tileBatchId: { in: tileBatchIds } },
          ],
          reservation: {
            status: 'ACTIVE',
            expiresAt: { gt: now },
          },
        },
        select: { tileSizeId: true, tileBatchId: true, units: true },
      });

    const reservedUnitsByTileSizeId = new Map<string, number>();
    const reservedUnitsByTileBatchId = new Map<string, number>();
    for (const item of activeReservedItems) {
      reservedUnitsByTileSizeId.set(
        item.tileSizeId,
        (reservedUnitsByTileSizeId.get(item.tileSizeId) ?? 0) + item.units,
      );
      if (item.tileBatchId) {
        reservedUnitsByTileBatchId.set(
          item.tileBatchId,
          (reservedUnitsByTileBatchId.get(item.tileBatchId) ?? 0) + item.units,
        );
      }
    }

    const shortages: Array<{
      scope: 'TILE_SIZE' | 'TILE_BATCH';
      tileSizeId?: string;
      tileBatchId?: string;
      requiredUnits: number;
      availableUnits: number;
      reservedUnits: number;
    }> = [];

    if (tileSizeIdsNeedingTileSizeStockCheck.length > 0) {
      const stocks = await this.prisma.stock.findMany({
        where: {
          companyId,
          tileSizeId: { in: tileSizeIdsNeedingTileSizeStockCheck },
        },
        select: { tileSizeId: true, availableUnits: true },
      });

      const stockByTileSizeId = new Map<string, number>();
      for (const s of stocks)
        stockByTileSizeId.set(s.tileSizeId, s.availableUnits);

      for (const tileSizeId of tileSizeIdsNeedingTileSizeStockCheck) {
        const stockUnits = stockByTileSizeId.get(tileSizeId);
        if (stockUnits === undefined) {
          throw new BadRequestException('No stock record found for tile size');
        }
        const reservedUnits = reservedUnitsByTileSizeId.get(tileSizeId) ?? 0;
        const effective = Math.max(0, stockUnits - reservedUnits);
        const requiredUnits =
          dto.items
            .filter((i) => i.tileSizeId === tileSizeId && !i.tileBatchId)
            .reduce((sum, i) => sum + i.units, 0) ?? 0;
        if (effective < requiredUnits) {
          shortages.push({
            scope: 'TILE_SIZE',
            tileSizeId,
            requiredUnits,
            availableUnits: effective,
            reservedUnits,
          });
        }
      }
    }

    if (tileBatchIds.length > 0) {
      type BatchStockRow = Prisma.TileBatchStockGetPayload<{
        select: { tileBatchId: true; availableUnits: true };
      }>;

      const batchStocks: BatchStockRow[] =
        await this.prisma.tileBatchStock.findMany({
          where: { companyId, tileBatchId: { in: tileBatchIds } },
          select: { tileBatchId: true, availableUnits: true },
        });

      const stockByTileBatchId = new Map<string, number>();
      for (const s of batchStocks)
        stockByTileBatchId.set(s.tileBatchId, s.availableUnits);

      for (const tileBatchId of tileBatchIds) {
        const stockUnits = stockByTileBatchId.get(tileBatchId);
        if (stockUnits === undefined) {
          throw new BadRequestException(
            'No batch stock record found for tile batch',
          );
        }
        const reservedUnits = reservedUnitsByTileBatchId.get(tileBatchId) ?? 0;
        const effective = Math.max(0, stockUnits - reservedUnits);
        const requiredUnits = requestedUnitsByTileBatchId.get(tileBatchId) ?? 0;
        if (effective < requiredUnits) {
          shortages.push({
            scope: 'TILE_BATCH',
            tileBatchId,
            requiredUnits,
            availableUnits: effective,
            reservedUnits,
          });
        }
      }
    }

    if (shortages.length > 0) {
      throw new ConflictException({
        message: 'Insufficient stock to create reservation',
        shortages,
      });
    }

    type CreatedReservation = Prisma.InventoryReservationGetPayload<{
      select: {
        id: true;
        projectId: true;
        estimateRunId: true;
        status: true;
        createdAt: true;
        expiresAt: true;
        releasedAt: true;
        items: {
          select: {
            id: true;
            tileSizeId: true;
            tileBatchId: true;
            units: true;
          };
        };
      };
    }>;

    const created: CreatedReservation =
      await this.prisma.inventoryReservation.create({
        data: {
          companyId,
          projectId: dto.projectId,
          estimateRunId: dto.estimateRunId ?? null,
          requestedByUserId,
          expiresAt,
          items: {
            create: dto.items.map((i) => ({
              tileSizeId: i.tileSizeId,
              tileBatchId: i.tileBatchId ?? null,
              units: i.units,
            })),
          },
        },
        select: {
          id: true,
          projectId: true,
          estimateRunId: true,
          status: true,
          createdAt: true,
          expiresAt: true,
          releasedAt: true,
          items: {
            select: {
              id: true,
              tileSizeId: true,
              tileBatchId: true,
              units: true,
            },
          },
        },
      });

    return created;
  }

  async release(reservationId: string) {
    const ctx = this.requestContext.get();
    if (!ctx?.companyId) {
      throw new InternalServerErrorException('Missing company context');
    }

    const companyId = ctx.companyId;

    try {
      type ReleasedReservation = Prisma.InventoryReservationGetPayload<{
        select: { id: true; status: true; releasedAt: true };
      }>;

      const updated: ReleasedReservation =
        await this.prisma.inventoryReservation.update({
          where: { companyId_id: { companyId, id: reservationId } },
          data: {
            status: 'RELEASED',
            releasedAt: new Date(),
          },
          select: {
            id: true,
            status: true,
            releasedAt: true,
          },
        });
      return updated;
    } catch {
      throw new BadRequestException('Unable to release reservation');
    }
  }
}
