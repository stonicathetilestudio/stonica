import { Injectable } from '@nestjs/common';
import {
  CostBreakdown,
  DecimalLike,
  InventorySnapshotItem,
  toNumber,
} from './types';

@Injectable()
export class LocalCostEngineService {
  compute(params: {
    labourRatePerArea: number;
    transport?: number;
    taxPercent?: number;
    netAreaBySurfaceId: Record<string, number>;
    projectTiles: Array<{
      surfaceId: string;
      tileSizeId: string;
      coverage: DecimalLike;
    }>;
    wastagePercentByProjectTileKey: Record<string, number>;
    inventorySnapshot: InventorySnapshotItem[];
  }): CostBreakdown {
    const transport = params.transport ?? 0;
    const taxPercent = params.taxPercent ?? 0;

    const priceByTileSizeId = new Map<string, number>();
    for (const item of params.inventorySnapshot) {
      priceByTileSizeId.set(item.tileSizeId, item.pricePerUnit);
    }

    const unitsByTileSizeId: Record<string, number> = {};

    for (const pt of params.projectTiles) {
      const surfaceArea = params.netAreaBySurfaceId[pt.surfaceId] ?? 0;
      const coverage = toNumber(pt.coverage);
      const key = `${pt.surfaceId}:${pt.tileSizeId}`;
      const wastagePercent = params.wastagePercentByProjectTileKey[key] ?? 0;

      if (coverage <= 0) {
        continue;
      }

      const requiredUnits = Math.ceil(
        (surfaceArea * (1 + wastagePercent / 100)) / coverage,
      );
      unitsByTileSizeId[pt.tileSizeId] =
        (unitsByTileSizeId[pt.tileSizeId] ?? 0) + requiredUnits;
    }

    let tileCost = 0;
    for (const [tileSizeId, units] of Object.entries(unitsByTileSizeId)) {
      const unitPrice = priceByTileSizeId.get(tileSizeId) ?? 0;
      tileCost += units * unitPrice;
    }

    const netArea = Object.values(params.netAreaBySurfaceId).reduce(
      (a, b) => a + b,
      0,
    );

    const labour = netArea * params.labourRatePerArea;

    const adhesive = 0;
    const grout = 0;
    const skirting = 0;

    const subtotal =
      tileCost + adhesive + grout + skirting + labour + transport;
    const tax = subtotal * (taxPercent / 100);

    const total = subtotal + tax;

    return {
      tileCost: round2(tileCost),
      adhesive: round2(adhesive),
      grout: round2(grout),
      skirting: round2(skirting),
      labour: round2(labour),
      transport: round2(transport),
      tax: round2(tax),
      total: round2(total),
      unitsByTileSizeId,
    };
  }
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}
