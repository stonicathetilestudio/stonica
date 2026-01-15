import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { RequestContextService } from '../request-context/request-context.service';
import { EnginePersistenceService } from '../engine/engine-persistence.service';
import { RunEstimateDto } from './dto/run-estimate.dto';
import { SurfaceIntelligenceService } from './engine/surface-intelligence.service';
import { PatternWastageService } from './engine/pattern-wastage.service';
import { InventoryValidationService } from './engine/inventory-validation.service';
import { LocalCostEngineService } from './engine/local-cost-engine.service';
import { RiskAssumptionsService } from './engine/risk-assumptions.service';
import { ConfidenceService } from './engine/confidence.service';
import { DecimalLike, toNumber } from './engine/types';
import { BillingService } from '../billing/billing.service';
import type {
  EstimateOutput,
  HumanReadableEstimate,
  PatternType,
  PricingUnit,
} from './engine/types';
import { randomUUID } from 'node:crypto';

@Injectable()
export class EstimatesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly requestContext: RequestContextService,
    private readonly persistence: EnginePersistenceService,
    private readonly billing: BillingService,
    private readonly surfaceIntelligence: SurfaceIntelligenceService,
    private readonly wastageEngine: PatternWastageService,
    private readonly inventory: InventoryValidationService,
    private readonly costEngine: LocalCostEngineService,
    private readonly riskEngine: RiskAssumptionsService,
    private readonly confidenceEngine: ConfidenceService,
  ) {}

  async run(dto: RunEstimateDto) {
    const ctx = this.requestContext.get();
    if (!ctx?.companyId) {
      throw new InternalServerErrorException('Missing company context');
    }

    await this.billing.assertCanRunAi({ credits: 1 });
    await this.billing.incrementAiRenders({ credits: 1 });

    const companyId = ctx.companyId;
    const requestedByUserId = ctx.userId;

    const pattern: PatternType = dto.pattern ?? 'NORMAL';
    const taxMode = dto.taxMode ?? 'EXCLUDED';
    const taxScope = dto.taxScope ?? 'MATERIAL_AND_LABOUR';

    const auditEvents: Array<{
      at: string;
      module: string;
      data?: Record<string, unknown>;
    }> = [];

    const inputJson = {
      requestedAt: new Date().toISOString(),
      request: dto,
      context: { companyId, requestedByUserId },
    };

    const estimateRunId = randomUUID();

    try {
      auditEvents.push({
        at: new Date().toISOString(),
        module: 'LOAD_PROJECT',
      });

      type ProjectRow = Prisma.ProjectGetPayload<{
        select: {
          id: true;
          companyId: true;
          company: {
            select: { defaultWastage: true; labourRate: true; currency: true };
          };
          rooms: {
            select: {
              id: true;
              name: true;
              surfaces: {
                select: {
                  id: true;
                  roomId: true;
                  type: true;
                  area: true;
                  width: true;
                  height: true;
                  patternOverride: true;
                  orientationDeg: true;
                  openings: { select: { area: true } };
                  tiles: {
                    select: {
                      surfaceId: true;
                      tileSizeId: true;
                      tileBatchId: true;
                      tileBatch: {
                        select: { id: true; batchCode: true; shadeCode: true };
                      };
                      wastagePercent: true;
                      tileSize: {
                        select: {
                          id: true;
                          width: true;
                          height: true;
                          coverage: true;
                          tile: {
                            select: { id: true; name: true; type: true };
                          };
                        };
                      };
                    };
                  };
                };
              };
            };
          };
        };
      }>;

      const project: ProjectRow | null = await this.prisma.project.findUnique({
        where: { companyId_id: { companyId, id: dto.projectId } },
        select: {
          id: true,
          companyId: true,
          company: {
            select: { defaultWastage: true, labourRate: true, currency: true },
          },
          rooms: {
            select: {
              id: true,
              name: true,
              surfaces: {
                select: {
                  id: true,
                  roomId: true,
                  type: true,
                  area: true,
                  width: true,
                  height: true,
                  patternOverride: true,
                  orientationDeg: true,
                  openings: {
                    select: { area: true },
                  },
                  tiles: {
                    select: {
                      surfaceId: true,
                      tileSizeId: true,
                      tileBatchId: true,
                      tileBatch: {
                        select: { id: true, batchCode: true, shadeCode: true },
                      },
                      wastagePercent: true,
                      tileSize: {
                        select: {
                          id: true,
                          width: true,
                          height: true,
                          coverage: true,
                          tile: {
                            select: { id: true, name: true, type: true },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      });

      if (!project) {
        throw new BadRequestException('Project not found');
      }

      const surfaces: Array<{
        id: string;
        roomId: string;
        type: string;
        area: DecimalLike;
        width?: DecimalLike | null;
        height?: DecimalLike | null;
        openings?: Array<{ area: DecimalLike }>;
      }> = [];
      const projectTiles: Array<{
        surfaceId: string;
        tileSizeId: string;
        tileBatchId?: string | null;
        batchCode?: string | null;
        shadeCode?: string | null;
        surfacePatternOverride?: PatternType | null;
        tileType: 'TILE' | 'SLAB';
        coverage: DecimalLike;
        tileId: string;
        tileName: string;
        width: DecimalLike;
        height: DecimalLike;
        projectTileWastagePercent?: number | null;
      }> = [];

      for (const room of project.rooms) {
        for (const surface of room.surfaces) {
          surfaces.push({
            id: surface.id,
            roomId: surface.roomId,
            type: surface.type,
            area: surface.area,
            width: surface.width ?? null,
            height: surface.height ?? null,
            openings: surface.openings ?? [],
          });

          for (const pt of surface.tiles) {
            projectTiles.push({
              surfaceId: pt.surfaceId,
              tileSizeId: pt.tileSizeId,
              tileBatchId: pt.tileBatchId ?? null,
              batchCode: pt.tileBatch?.batchCode ?? null,
              shadeCode: pt.tileBatch?.shadeCode ?? null,
              surfacePatternOverride: surface.patternOverride ?? null,
              tileType: pt.tileSize.tile.type,
              coverage: pt.tileSize.coverage,
              tileId: pt.tileSize.tile.id,
              tileName: pt.tileSize.tile.name,
              width: pt.tileSize.width,
              height: pt.tileSize.height,
              projectTileWastagePercent: toNumber(pt.wastagePercent),
            });
          }
        }
      }

      auditEvents.push({
        at: new Date().toISOString(),
        module: 'A_SURFACE_INTELLIGENCE',
        data: { surfaceCount: surfaces.length },
      });

      const surfaceIntelligence = this.surfaceIntelligence.compute({
        surfaces,
      });

      auditEvents.push({
        at: new Date().toISOString(),
        module: 'B_PATTERN_WASTAGE',
        data: { pattern },
      });

      const companyDefaultWastagePercent = Number(
        project.company.defaultWastage,
      );

      const wastage = this.wastageEngine.compute({
        pattern,
        companyDefaultWastagePercent,
        dealerWastagePercent: dto.dealerWastagePercent,
        projectTiles: projectTiles.map((pt) => ({
          surfaceId: pt.surfaceId,
          tileSizeId: pt.tileSizeId,
          tileType: pt.tileType,
          patternOverride: pt.surfacePatternOverride ?? null,
          projectTileWastagePercent: pt.projectTileWastagePercent,
        })),
      });

      const requiredUnitsBySurfaceTileKey: Record<string, number> = {};
      for (const pt of projectTiles) {
        const surfaceArea =
          surfaceIntelligence.netAreaBySurfaceId[pt.surfaceId] ?? 0;
        const coverage = toNumber(pt.coverage);
        const key = `${pt.surfaceId}:${pt.tileSizeId}`;
        const wastagePercent = wastage.wastagePercentByProjectTileKey[key] ?? 0;
        if (coverage <= 0) {
          requiredUnitsBySurfaceTileKey[key] = 0;
          continue;
        }
        requiredUnitsBySurfaceTileKey[key] = Math.ceil(
          (surfaceArea * (1 + wastagePercent / 100)) / coverage,
        );
      }

      const requiredUnitsByTileSizeId: Record<string, number> = {};
      for (const [key, units] of Object.entries(
        requiredUnitsBySurfaceTileKey,
      )) {
        const tileSizeId = key.split(':')[1] ?? '';
        if (!tileSizeId) continue;
        requiredUnitsByTileSizeId[tileSizeId] =
          (requiredUnitsByTileSizeId[tileSizeId] ?? 0) + units;
      }

      const requiredUnitsByTileSizeIdForInventory: Record<string, number> = {};
      for (const pt of projectTiles) {
        if (pt.tileBatchId) continue;
        const key = `${pt.surfaceId}:${pt.tileSizeId}`;
        const units = requiredUnitsBySurfaceTileKey[key] ?? 0;
        requiredUnitsByTileSizeIdForInventory[pt.tileSizeId] =
          (requiredUnitsByTileSizeIdForInventory[pt.tileSizeId] ?? 0) + units;
      }

      const requiredUnitsByTileBatchId: Record<string, number> = {};
      const tileBatchIds: string[] = [];
      for (const pt of projectTiles) {
        if (!pt.tileBatchId) continue;
        tileBatchIds.push(pt.tileBatchId);
        const key = `${pt.surfaceId}:${pt.tileSizeId}`;
        const units = requiredUnitsBySurfaceTileKey[key] ?? 0;
        requiredUnitsByTileBatchId[pt.tileBatchId] =
          (requiredUnitsByTileBatchId[pt.tileBatchId] ?? 0) + units;
      }

      auditEvents.push({
        at: new Date().toISOString(),
        module: 'C_INVENTORY_VALIDATION',
        data: {
          tileSizeCount: Object.keys(requiredUnitsByTileSizeIdForInventory)
            .length,
        },
      });

      const inventory = await this.inventory.validateAndSnapshot({
        companyId,
        tileSizeIds: Object.keys(requiredUnitsByTileSizeIdForInventory),
        tileBatchIds,
        requiredUnitsByTileSizeId: requiredUnitsByTileSizeIdForInventory,
        requiredUnitsByTileBatchId,
      });

      const unitPriceByTileSizeId = new Map<string, number>();
      const pricingUnitByTileSizeId = new Map<string, PricingUnit>();
      const currencyByTileSizeId = new Map<string, string>();
      const unitsPerBoxByTileSizeId = new Map<string, number | null>();
      const minOrderBoxesByTileSizeId = new Map<string, number | null>();
      const priceCreatedAtIsoByTileSizeId = new Map<string, string | null>();
      for (const item of inventory.snapshot) {
        unitPriceByTileSizeId.set(item.tileSizeId, item.pricePerUnit);
        pricingUnitByTileSizeId.set(item.tileSizeId, item.pricingUnit);
        currencyByTileSizeId.set(item.tileSizeId, item.currency);
        unitsPerBoxByTileSizeId.set(item.tileSizeId, item.unitsPerBox);
        minOrderBoxesByTileSizeId.set(item.tileSizeId, item.minOrderBoxes);
        priceCreatedAtIsoByTileSizeId.set(
          item.tileSizeId,
          item.priceCreatedAtIso,
        );
      }

      auditEvents.push({
        at: new Date().toISOString(),
        module: 'D_LOCAL_COST_ENGINE',
      });

      const cost = this.costEngine.compute({
        labourRatePerArea: Number(project.company.labourRate),
        transport: dto.transport,
        taxPercent: dto.taxPercent,
        taxMode,
        taxScope,
        netAreaBySurfaceId: surfaceIntelligence.netAreaBySurfaceId,
        projectTiles: projectTiles.map((pt) => ({
          surfaceId: pt.surfaceId,
          tileSizeId: pt.tileSizeId,
          coverage: pt.coverage,
        })),
        wastagePercentByProjectTileKey: wastage.wastagePercentByProjectTileKey,
        inventorySnapshot: inventory.snapshot,
      });

      const requiredBoxesByTileSizeId = cost.requiredBoxesByTileSizeId ?? {};
      const procurementUnitsByTileSizeId =
        cost.procurementUnitsByTileSizeId ?? {};

      auditEvents.push({
        at: new Date().toISOString(),
        module: 'E_RISK_ASSUMPTIONS',
      });

      const risk = this.riskEngine.generate({
        pattern,
        dealerOverrideApplied: wastage.overrides.dealerOverrideApplied,
        inventoryIssues: inventory.issues,
        geometryHasOnlyArea: true,
        taxPercent: dto.taxPercent,
        taxMode,
        taxScope,
      });

      auditEvents.push({
        at: new Date().toISOString(),
        module: 'F_CONFIDENCE',
      });

      const confidence = this.confidenceEngine.compute({
        dealerOverrideApplied: wastage.overrides.dealerOverrideApplied,
        inventoryIssues: inventory.issues,
        geometryHasOnlyArea: true,
        pattern,
      });

      const priceLockTimestampIso = (() => {
        const timestamps = inventory.snapshot
          .map((s) => s.priceCreatedAtIso)
          .filter((t): t is string => typeof t === 'string');
        if (timestamps.length === 0) return null;
        timestamps.sort();
        return timestamps[timestamps.length - 1];
      })();

      const roomBlocks: HumanReadableEstimate['rooms'] = project.rooms.map(
        (room) => {
          const surfaces = room.surfaces.map((surface) => {
            const area = toNumber(surface.area);
            const tiles = surface.tiles.map((pt) => {
              const tileSize = pt.tileSize;
              const tile = tileSize.tile;
              const coverage = toNumber(tileSize.coverage);
              const width = toNumber(tileSize.width);
              const height = toNumber(tileSize.height);
              const key = `${pt.surfaceId}:${pt.tileSizeId}`;
              const wastagePercent =
                wastage.wastagePercentByProjectTileKey[key] ?? 0;
              const wastageSourceRaw =
                wastage.wastageSourceByProjectTileKey[key] ?? 'PATTERN_BASED';
              const wastageSource =
                wastageSourceRaw === 'SURFACE_PATTERN_OVERRIDE'
                  ? 'PATTERN_BASED'
                  : wastageSourceRaw;
              const requiredUnits = requiredUnitsBySurfaceTileKey[key] ?? 0;
              const unitPrice = unitPriceByTileSizeId.get(pt.tileSizeId) ?? 0;
              const pricingUnit =
                pricingUnitByTileSizeId.get(pt.tileSizeId) ?? 'PER_UNIT';
              const currency =
                currencyByTileSizeId.get(pt.tileSizeId) ??
                project.company.currency ??
                'INR';
              const unitsPerBox =
                unitsPerBoxByTileSizeId.get(pt.tileSizeId) ?? null;
              const minOrderBoxes =
                minOrderBoxesByTileSizeId.get(pt.tileSizeId) ?? null;

              const tileBatchId = pt.tileBatchId ?? null;
              const batchCode = pt.tileBatch?.batchCode ?? null;
              const shadeCode = pt.tileBatch?.shadeCode ?? null;

              const requiredBoxes =
                requiredBoxesByTileSizeId[pt.tileSizeId] ?? null;
              const procurementUnits =
                procurementUnitsByTileSizeId[pt.tileSizeId] ?? requiredUnits;

              const materialCost =
                pricingUnit === 'PER_BOX' && typeof requiredBoxes === 'number'
                  ? round2(requiredBoxes * unitPrice)
                  : round2(procurementUnits * unitPrice);

              return {
                tileSizeId: pt.tileSizeId,
                tileId: tile.id,
                tileName: tile.name,
                tileType: tile.type,
                tileBatchId,
                batchCode,
                shadeCode,
                sizeLabel: `${width}x${height}`,
                coverage,
                wastagePercent,
                wastageSource,
                requiredUnits,
                requiredBoxes,
                procurementUnits,
                unitPrice,
                pricingUnit,
                currency,
                unitsPerBox,
                minOrderBoxes,
                materialCost,
              };
            });

            return {
              surfaceId: surface.id,
              type: surface.type,
              area,
              tiles,
            };
          });

          return {
            roomId: room.id,
            name: room.name,
            surfaces,
          };
        },
      );

      const humanReadable: HumanReadableEstimate = {
        projectId: project.id,
        rooms: roomBlocks,
        totals: {
          tileCost: cost.tileCost,
          adhesive: cost.adhesive,
          grout: cost.grout,
          skirting: cost.skirting,
          labour: cost.labour,
          transport: cost.transport,
          tax: cost.tax,
          total: cost.total,
        },
        risks: {
          riskFlags: risk.riskFlags,
          installationAssumptions: risk.installationAssumptions,
          materialAssumptions: risk.materialAssumptions,
          legalDisclaimers: risk.legalDisclaimers,
        },
        confidenceScore: confidence.score,
      };

      const projectSnapshot = {
        projectId: project.id,
        rooms: project.rooms.map((room) => ({
          id: room.id,
          name: room.name,
          surfaces: room.surfaces.map((surface) => ({
            id: surface.id,
            type: surface.type,
            area: toNumber(surface.area),
            tiles: surface.tiles.map((pt) => ({
              surfaceId: pt.surfaceId,
              tileSizeId: pt.tileSizeId,
              tileId: pt.tileSize.tile.id,
              tileName: pt.tileSize.tile.name,
              tileType: pt.tileSize.tile.type,
              width: toNumber(pt.tileSize.width),
              height: toNumber(pt.tileSize.height),
              coverage: toNumber(pt.tileSize.coverage),
            })),
          })),
        })),
      };

      const engineJson = {
        projectId: project.id,
        pattern,
        tax: {
          percent: dto.taxPercent ?? null,
          mode: taxMode,
          scope: taxScope,
        },
        priceLockTimestampIso,
        projectSnapshot,
        surfaceIntelligence,
        wastage,
        inventory,
        cost,
        risk,
        confidence,
        humanReadable,
      };

      const output: EstimateOutput = {
        projectId: project.id,
        pattern,
        surfaceIntelligence,
        wastage,
        inventory,
        cost,
        risk,
        confidence,
        machineReadable: { json: engineJson },
        humanReadable,
        version: { createdAt: '' },
      };

      const auditJson = {
        events: auditEvents,
        policies: {
          rounding: {
            units: 'CEIL',
            boxes: 'CEIL',
            money: 'ROUND_2',
          },
          packaging: {
            requiredBoxes: 'CEIL_BY_UNITS_PER_BOX_OR_COVERAGE_PER_BOX',
            procurementUnits:
              'BOXES_MULTIPLIED_BY_UNITS_PER_BOX_WHEN_AVAILABLE',
          },
          pricingSelection: {
            type: 'LATEST_PRICE_RECORD_PER_TILE_SIZE',
          },
          tax: {
            mode: taxMode,
            scope: taxScope,
          },
        },
        modules: {
          surfaceIntelligence: {
            geometryUsed: surfaceIntelligence.geometryUsed,
          },
          wastage: {
            rules: wastage.rules,
            overrides: wastage.overrides,
            sourceByProjectTileKey: wastage.wastageSourceByProjectTileKey,
          },
          inventory: {
            issues: inventory.issues,
            snapshot: inventory.snapshot,
            requiredUnitsByTileSizeId,
          },
          confidence: confidence.rules,
        },
      };

      const versionCreatedAt = new Date();
      const versionSnapshotJson = {
        engine: {
          name: 'Dealer-Truth Estimate Engine',
          version: 1,
          estimateRunId,
          createdAt: new Date().toISOString(),
        },
        input: inputJson,
        projectSnapshot,
        lockedInventory: {
          lockedAtIso: new Date().toISOString(),
          priceLockTimestampIso,
          snapshot: inventory.snapshot,
          requiredUnitsByTileSizeId,
          requiredBoxesByTileSizeId,
          procurementUnitsByTileSizeId,
        },
        output: engineJson,
        audit: auditJson,
      };

      const persisted = await this.persistence.persistEstimateSuccess({
        estimateRunId,
        projectId: project.id,
        versionCreatedAt,
        pattern,
        confidenceScore: confidence.score,
        inputJson,
        outputJson: output as unknown as Record<string, unknown>,
        auditJson,
        versionSnapshotJson,
        requestedByUserId: requestedByUserId ?? undefined,
      });

      output.version.createdAt = persisted.versionCreatedAt.toISOString();
      const machineJson = output.machineReadable.json;
      machineJson.estimateRunId = estimateRunId;
      machineJson.versionCreatedAt = output.version.createdAt;

      return output;
    } catch (e) {
      const auditJson = { events: auditEvents, error: serializeError(e) };

      try {
        await this.persistence.persistEstimateFailure({
          estimateRunId,
          projectId: dto.projectId,
          pattern,
          inputJson,
          auditJson,
          requestedByUserId: requestedByUserId ?? undefined,
        });
      } catch {
        // swallow: original error should surface
      }

      throw new BadRequestException('Unable to run estimate');
    }
  }

  async listEstimateRuns(projectId: string) {
    const ctx = this.requestContext.get();
    if (!ctx?.companyId) {
      throw new InternalServerErrorException('Missing company context');
    }

    const companyId = ctx.companyId;
    return this.prisma.estimateRun.findMany({
      where: { companyId, projectId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        projectId: true,
        status: true,
        confidenceScore: true,
        pattern: true,
        versionCreatedAt: true,
        createdAt: true,
      },
    });
  }

  async getEstimateRun(estimateRunId: string) {
    const ctx = this.requestContext.get();
    if (!ctx?.companyId) {
      throw new InternalServerErrorException('Missing company context');
    }

    const companyId = ctx.companyId;
    const run = await this.prisma.estimateRun.findUnique({
      where: { companyId_id: { companyId, id: estimateRunId } },
      select: {
        id: true,
        projectId: true,
        status: true,
        confidenceScore: true,
        pattern: true,
        inputJson: true,
        outputJson: true,
        auditJson: true,
        versionCreatedAt: true,
        createdAt: true,
      },
    });

    if (!run) {
      throw new BadRequestException('Estimate run not found');
    }

    return run;
  }
}

function serializeError(e: unknown): Record<string, unknown> {
  if (e instanceof Error) {
    return { name: e.name, message: e.message, stack: e.stack };
  }
  return { value: e };
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}
