import { Injectable } from '@nestjs/common';
import {
  CostBreakdown,
  DecimalLike,
  InventorySnapshotItem,
  PricingUnit,
  TaxMode,
  TaxScope,
  toNumber,
} from './types';

@Injectable()
export class LocalCostEngineService {
  compute(params: {
    labourRatePerArea: number;
    transport?: number;
    taxPercent?: number;
    taxMode?: TaxMode;
    taxScope?: TaxScope;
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
    const taxMode: TaxMode = params.taxMode ?? 'EXCLUDED';
    const taxScope: TaxScope = params.taxScope ?? 'MATERIAL_AND_LABOUR';

    const priceByTileSizeId = new Map<string, number>();
    const pricingUnitByTileSizeId = new Map<string, PricingUnit>();
    const unitsPerBoxByTileSizeId = new Map<string, number | null>();
    const coveragePerBoxByTileSizeId = new Map<string, number | null>();
    const minOrderBoxesByTileSizeId = new Map<string, number | null>();
    for (const item of params.inventorySnapshot) {
      priceByTileSizeId.set(item.tileSizeId, item.pricePerUnit);
      pricingUnitByTileSizeId.set(item.tileSizeId, item.pricingUnit);
      unitsPerBoxByTileSizeId.set(item.tileSizeId, item.unitsPerBox);
      coveragePerBoxByTileSizeId.set(item.tileSizeId, item.coveragePerBox);
      minOrderBoxesByTileSizeId.set(item.tileSizeId, item.minOrderBoxes);
    }

    const unitsByTileSizeId: Record<string, number> = {};
    const areaWithWastageByTileSizeId: Record<string, number> = {};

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

      areaWithWastageByTileSizeId[pt.tileSizeId] =
        (areaWithWastageByTileSizeId[pt.tileSizeId] ?? 0) +
        surfaceArea * (1 + wastagePercent / 100);
    }

    const requiredBoxesByTileSizeId: Record<string, number | null> = {};
    const procurementUnitsByTileSizeId: Record<string, number> = {};

    const hasInventory = params.inventorySnapshot.length > 0;
    if (hasInventory) {
      for (const [tileSizeId, requiredUnits] of Object.entries(
        unitsByTileSizeId,
      )) {
        const unitsPerBox = unitsPerBoxByTileSizeId.get(tileSizeId) ?? null;
        const coveragePerBox =
          coveragePerBoxByTileSizeId.get(tileSizeId) ?? null;
        const minOrderBoxes = minOrderBoxesByTileSizeId.get(tileSizeId) ?? null;

        let boxes: number | null = null;
        if (unitsPerBox && unitsPerBox > 0) {
          boxes = Math.ceil(requiredUnits / unitsPerBox);
        } else if (coveragePerBox && coveragePerBox > 0) {
          const area = areaWithWastageByTileSizeId[tileSizeId] ?? 0;
          boxes = Math.ceil(area / coveragePerBox);
        }

        if (boxes !== null && minOrderBoxes && minOrderBoxes > boxes) {
          boxes = minOrderBoxes;
        }

        requiredBoxesByTileSizeId[tileSizeId] = boxes;

        if (boxes === null) {
          procurementUnitsByTileSizeId[tileSizeId] = requiredUnits;
          continue;
        }

        if (unitsPerBox && unitsPerBox > 0) {
          procurementUnitsByTileSizeId[tileSizeId] = boxes * unitsPerBox;
        } else {
          // derive an integer procurement unit count from box coverage where possible
          const first = params.projectTiles.find(
            (p) => p.tileSizeId === tileSizeId,
          );
          const coverage = first ? toNumber(first.coverage) : 0;
          if (coverage > 0 && coveragePerBox && coveragePerBox > 0) {
            procurementUnitsByTileSizeId[tileSizeId] = Math.ceil(
              (boxes * coveragePerBox) / coverage,
            );
          } else {
            procurementUnitsByTileSizeId[tileSizeId] = requiredUnits;
          }
        }
      }
    }

    let tileCost = 0;
    if (hasInventory) {
      for (const [tileSizeId, requiredUnits] of Object.entries(
        unitsByTileSizeId,
      )) {
        const unitPrice = priceByTileSizeId.get(tileSizeId) ?? 0;
        const pricingUnit =
          pricingUnitByTileSizeId.get(tileSizeId) ?? 'PER_UNIT';
        const boxes = requiredBoxesByTileSizeId[tileSizeId] ?? null;
        const procurementUnits =
          procurementUnitsByTileSizeId[tileSizeId] ?? requiredUnits;

        if (pricingUnit === 'PER_BOX' && boxes !== null) {
          tileCost += boxes * unitPrice;
        } else {
          tileCost += procurementUnits * unitPrice;
        }
      }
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

    const taxableBase =
      taxScope === 'MATERIAL_ONLY'
        ? tileCost + adhesive + grout + skirting
        : tileCost + adhesive + grout + skirting + labour + transport;

    const tax =
      taxPercent <= 0
        ? 0
        : taxMode === 'INCLUDED'
          ? taxableBase - taxableBase / (1 + taxPercent / 100)
          : taxableBase * (taxPercent / 100);

    const total = taxMode === 'INCLUDED' ? subtotal : subtotal + tax;

    return {
      tileCost: round2(tileCost),
      adhesive: round2(adhesive),
      grout: round2(grout),
      skirting: round2(skirting),
      labour: round2(labour),
      transport: round2(transport),
      tax: round2(tax),
      total: round2(total),
      requiredBoxesByTileSizeId: hasInventory
        ? requiredBoxesByTileSizeId
        : undefined,
      procurementUnitsByTileSizeId: hasInventory
        ? procurementUnitsByTileSizeId
        : undefined,
      unitsByTileSizeId,
    };
  }
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}
