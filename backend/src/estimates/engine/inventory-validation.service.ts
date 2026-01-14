import { Injectable } from '@nestjs/common';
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
    requiredUnitsByTileSizeId: Record<string, number>;
  }): Promise<InventoryValidationResult> {
    const issues: InventoryValidationIssue[] = [];

    const uniqueTileSizeIds = Array.from(new Set(params.tileSizeIds));
    if (uniqueTileSizeIds.length === 0) {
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
        stock: { select: { availableUnits: true } },
        prices: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: { id: true, pricePerUnit: true },
        },
      },
    });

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
      }

      const stockUnits = ts.stock?.availableUnits ?? null;
      if (stockUnits === null) {
        issues.push({
          code: 'MISSING_STOCK',
          message: 'No stock record found for tile size',
          data: { tileSizeId: ts.id },
        });
      } else {
        const required = params.requiredUnitsByTileSizeId[ts.id] ?? 0;
        if (stockUnits < required) {
          issues.push({
            code: 'INSUFFICIENT_STOCK',
            message: 'Stock is insufficient for required units',
            data: {
              tileSizeId: ts.id,
              requiredUnits: required,
              availableUnits: stockUnits,
            },
          });
        }
      }

      snapshot.push({
        tileSizeId: ts.id,
        tileId: ts.tileId,
        tileType: ts.tile.type as 'TILE' | 'SLAB',
        pricePerUnit: price ? toNumber(price.pricePerUnit) : 0,
        priceRecordId: price?.id ?? '',
        stockAvailableUnits: stockUnits,
      });
    }

    issues.push({
      code: 'BATCH_SHADE_NOT_TRACKED',
      message:
        'Batch/shade consistency cannot be validated because no batch/shade model exists yet',
    });

    const ok =
      issues.filter((i) => i.code !== 'BATCH_SHADE_NOT_TRACKED').length === 0;

    return { ok, issues, snapshot };
  }
}
