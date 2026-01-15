import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import {
  InventorySnapshotItem,
  InventoryValidationIssue,
  InventoryValidationResult,
  toNumber,
} from './types';

@Injectable()
export class InventoryValidationService {
  constructor(private readonly prisma: PrismaService) {}

  async validateAndSnapshot(params: {
    companyId: string;
    tileSizeIds: string[];
    tileBatchIds?: string[];
    requiredUnitsByTileSizeId: Record<string, number>;
    requiredUnitsByTileBatchId?: Record<string, number>;
  }): Promise<InventoryValidationResult> {
    const issues: InventoryValidationIssue[] = [];

    const company = await this.prisma.company.findUnique({
      where: { id: params.companyId },
      select: { currency: true },
    });

    const currency = company?.currency ?? 'INR';

    const uniqueTileSizeIds = Array.from(new Set(params.tileSizeIds));
    const uniqueTileBatchIds = Array.from(new Set(params.tileBatchIds ?? []));

    if (uniqueTileSizeIds.length === 0 && uniqueTileBatchIds.length === 0) {
      return {
        ok: false,
        issues: [{ code: 'NO_TILE_SIZES', message: 'No tile sizes selected' }],
        snapshot: [],
      };
    }

    const tileSizes = await this.prisma.tileSize.findMany({
      where: { companyId: params.companyId, id: { in: uniqueTileSizeIds } },
      select: {
        id: true,
        tileId: true,
        tile: { select: { type: true } },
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
            createdAt: true,
            pricingUnit: true,
          },
        },
      },
    });

    const now = new Date();

    type ActiveReservation = Prisma.InventoryReservationGetPayload<{
      select: {
        id: true;
        items: {
          select: { tileSizeId: true; tileBatchId: true; units: true };
        };
      };
    }>;

    const activeReservations: ActiveReservation[] =
      await this.prisma.inventoryReservation.findMany({
        where: {
          companyId: params.companyId,
          status: 'ACTIVE',
          expiresAt: { gt: now },
        },
        select: {
          id: true,
          items: {
            select: { tileSizeId: true, tileBatchId: true, units: true },
          },
        },
      });

    const reservedUnitsByTileSizeId = new Map<string, number>();
    const reservedUnitsByTileBatchId = new Map<string, number>();
    for (const r of activeReservations) {
      for (const item of r.items) {
        reservedUnitsByTileSizeId.set(
          item.tileSizeId,
          (reservedUnitsByTileSizeId.get(item.tileSizeId) ?? 0) + item.units,
        );
        if (item.tileBatchId) {
          reservedUnitsByTileBatchId.set(
            item.tileBatchId,
            (reservedUnitsByTileBatchId.get(item.tileBatchId) ?? 0) +
              item.units,
          );
        }
      }
    }

    const foundIds = new Set(tileSizes.map((t) => t.id));
    for (const id of uniqueTileSizeIds) {
      if (!foundIds.has(id)) {
        issues.push({
          code: 'TILE_SIZE_NOT_FOUND',
          message: `Tile size not found: ${id}`,
          data: { tileSizeId: id },
        });
      }
    }

    const snapshot: InventorySnapshotItem[] = [];

    for (const ts of tileSizes) {
      const price = ts.prices[0];
      if (!price) {
        issues.push({
          code: 'MISSING_PRICE',
          message: 'No price record found for tile size',
          data: { tileSizeId: ts.id },
        });

        issues.push({
          code: 'PRICE_VALIDITY_UNKNOWN',
          message:
            'Price validity window cannot be determined because no price record exists for this tile size',
          data: { tileSizeId: ts.id },
        });
      }

      const required = params.requiredUnitsByTileSizeId[ts.id] ?? 0;
      if (required > 0) {
        const unitsPerBox = ts.unitsPerBox ?? null;
        const coveragePerBox = ts.coveragePerBox
          ? toNumber(ts.coveragePerBox)
          : null;
        if (
          (!unitsPerBox || unitsPerBox <= 0) &&
          (!coveragePerBox || coveragePerBox <= 0)
        ) {
          issues.push({
            code: 'PACKAGING_UNKNOWN',
            message:
              'Packaging metadata is missing (unitsPerBox) so procurement boxes cannot be determined reliably',
            data: { tileSizeId: ts.id },
          });
        }
      }

      const stockUnits = ts.stock?.availableUnits ?? null;
      const reservedUnits = reservedUnitsByTileSizeId.get(ts.id) ?? 0;
      if (stockUnits === null) {
        issues.push({
          code: 'MISSING_STOCK',
          message: 'No stock record found for tile size',
          data: { tileSizeId: ts.id },
        });
      } else {
        const effectiveStockUnits = Math.max(0, stockUnits - reservedUnits);
        if (effectiveStockUnits < required) {
          issues.push({
            code: 'INSUFFICIENT_STOCK',
            message: 'Stock is insufficient for required units',
            data: {
              tileSizeId: ts.id,
              requiredUnits: required,
              availableUnits: effectiveStockUnits,
              reservedUnits,
            },
          });
        }
      }

      const effectiveSnapshotStockUnits =
        stockUnits === null ? null : Math.max(0, stockUnits - reservedUnits);
      snapshot.push({
        tileSizeId: ts.id,
        tileId: ts.tileId,
        tileType: ts.tile.type as 'TILE' | 'SLAB',
        pricePerUnit: price ? toNumber(price.pricePerUnit) : 0,
        priceRecordId: price?.id ?? '',
        priceCreatedAtIso: price?.createdAt
          ? price.createdAt.toISOString()
          : null,
        pricingUnit: (price?.pricingUnit ??
          'PER_UNIT') as InventorySnapshotItem['pricingUnit'],
        currency,
        unitsPerBox: ts.unitsPerBox ?? null,
        coveragePerBox: ts.coveragePerBox ? toNumber(ts.coveragePerBox) : null,
        minOrderBoxes: ts.minOrderBoxes ?? null,
        stockAvailableUnits: effectiveSnapshotStockUnits,
      });
    }

    if (uniqueTileBatchIds.length > 0) {
      type Batch = Prisma.TileBatchGetPayload<{
        select: {
          id: true;
          tileSizeId: true;
          batchCode: true;
          shadeCode: true;
          tileSize: {
            select: {
              id: true;
              tileId: true;
              tile: { select: { type: true } };
              unitsPerBox: true;
              coveragePerBox: true;
              minOrderBoxes: true;
              prices: {
                orderBy: { createdAt: 'desc' };
                take: 1;
                select: {
                  id: true;
                  pricePerUnit: true;
                  createdAt: true;
                  pricingUnit: true;
                };
              };
            };
          };
          stock: { select: { availableUnits: true } };
        };
      }>;

      const batches: Batch[] = await this.prisma.tileBatch.findMany({
        where: { companyId: params.companyId, id: { in: uniqueTileBatchIds } },
        select: {
          id: true,
          tileSizeId: true,
          batchCode: true,
          shadeCode: true,
          tileSize: {
            select: {
              id: true,
              tileId: true,
              tile: { select: { type: true } },
              unitsPerBox: true,
              coveragePerBox: true,
              minOrderBoxes: true,
              prices: {
                orderBy: { createdAt: 'desc' },
                take: 1,
                select: {
                  id: true,
                  pricePerUnit: true,
                  createdAt: true,
                  pricingUnit: true,
                },
              },
            },
          },
          stock: { select: { availableUnits: true } },
        },
      });

      const foundBatchIds = new Set(batches.map((b) => b.id));
      for (const id of uniqueTileBatchIds) {
        if (!foundBatchIds.has(id)) {
          issues.push({
            code: 'TILE_BATCH_NOT_FOUND',
            message: `Tile batch not found: ${id}`,
            data: { tileBatchId: id },
          });
        }
      }

      for (const b of batches) {
        const required = (params.requiredUnitsByTileBatchId ?? {})[b.id] ?? 0;

        const price = b.tileSize.prices[0];
        if (!price) {
          issues.push({
            code: 'MISSING_PRICE',
            message: 'No price record found for tile size (via batch)',
            data: { tileSizeId: b.tileSizeId, tileBatchId: b.id },
          });

          issues.push({
            code: 'PRICE_VALIDITY_UNKNOWN',
            message:
              'Price validity window cannot be determined because no price record exists for this tile size',
            data: { tileSizeId: b.tileSizeId, tileBatchId: b.id },
          });
        }

        if (required > 0) {
          const unitsPerBox = b.tileSize.unitsPerBox ?? null;
          const coveragePerBox = b.tileSize.coveragePerBox
            ? toNumber(b.tileSize.coveragePerBox)
            : null;
          if (
            (!unitsPerBox || unitsPerBox <= 0) &&
            (!coveragePerBox || coveragePerBox <= 0)
          ) {
            issues.push({
              code: 'PACKAGING_UNKNOWN',
              message:
                'Packaging metadata is missing (unitsPerBox) so procurement boxes cannot be determined reliably',
              data: { tileSizeId: b.tileSizeId, tileBatchId: b.id },
            });
          }
        }

        const stockUnits = b.stock?.availableUnits ?? null;
        const reservedUnits = reservedUnitsByTileBatchId.get(b.id) ?? 0;
        if (stockUnits === null) {
          issues.push({
            code: 'MISSING_STOCK',
            message: 'No batch stock record found for tile batch',
            data: { tileBatchId: b.id },
          });
        } else {
          const effectiveStockUnits = Math.max(0, stockUnits - reservedUnits);
          if (effectiveStockUnits < required) {
            issues.push({
              code: 'INSUFFICIENT_STOCK',
              message: 'Batch stock is insufficient for required units',
              data: {
                tileBatchId: b.id,
                requiredUnits: required,
                availableUnits: effectiveStockUnits,
                reservedUnits,
              },
            });
          }
        }

        const effectiveSnapshotStockUnits =
          stockUnits === null ? null : Math.max(0, stockUnits - reservedUnits);
        snapshot.push({
          tileSizeId: b.tileSizeId,
          tileId: b.tileSize.tileId,
          tileType: b.tileSize.tile.type as 'TILE' | 'SLAB',
          tileBatchId: b.id,
          batchCode: b.batchCode ?? null,
          shadeCode: b.shadeCode ?? null,
          pricePerUnit: price ? toNumber(price.pricePerUnit) : 0,
          priceRecordId: price?.id ?? '',
          priceCreatedAtIso: price?.createdAt
            ? price.createdAt.toISOString()
            : null,
          pricingUnit: (price?.pricingUnit ??
            'PER_UNIT') as InventorySnapshotItem['pricingUnit'],
          currency,
          unitsPerBox: b.tileSize.unitsPerBox ?? null,
          coveragePerBox: b.tileSize.coveragePerBox
            ? toNumber(b.tileSize.coveragePerBox)
            : null,
          minOrderBoxes: b.tileSize.minOrderBoxes ?? null,
          stockAvailableUnits: effectiveSnapshotStockUnits,
        });
      }
    }

    const ok = issues.length === 0;

    return { ok, issues, snapshot };
  }
}
