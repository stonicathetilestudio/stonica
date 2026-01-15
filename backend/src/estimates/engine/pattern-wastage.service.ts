import { Injectable } from '@nestjs/common';
import { PatternWastageResult, PatternType, WastageRuleAudit } from './types';

@Injectable()
export class PatternWastageService {
  compute(params: {
    pattern: PatternType;
    companyDefaultWastagePercent: number;
    dealerWastagePercent?: number;
    projectTiles: Array<{
      surfaceId: string;
      tileSizeId: string;
      tileType: 'TILE' | 'SLAB';
      patternOverride?: PatternType | null;
      projectTileWastagePercent?: number | null;
    }>;
  }): PatternWastageResult {
    const rules: WastageRuleAudit[] = [];

    const base = clampPercent(params.companyDefaultWastagePercent);

    rules.push({
      ruleId: 'BASE_COMPANY_DEFAULT',
      input: { companyDefaultWastagePercent: base },
      output: { base },
    });

    const wastagePercentByProjectTileKey: Record<string, number> = {};
    const wastageSourceByProjectTileKey: PatternWastageResult['wastageSourceByProjectTileKey'] =
      {};

    for (const pt of params.projectTiles) {
      const effectivePattern = pt.patternOverride ?? params.pattern;
      const patternFactor = (() => {
        switch (effectivePattern) {
          case 'BOOKMATCH':
            return 12;
          case 'HERRINGBONE':
            return 15;
          case 'NORMAL':
          default:
            return 0;
        }
      })();

      if (pt.patternOverride) {
        rules.push({
          ruleId: 'SURFACE_PATTERN_OVERRIDE',
          input: {
            surfaceId: pt.surfaceId,
            tileSizeId: pt.tileSizeId,
            patternOverride: pt.patternOverride,
          },
          output: { effectivePattern },
        });
      }

      rules.push({
        ruleId: 'PATTERN_FACTOR',
        input: {
          pattern: effectivePattern,
          surfaceId: pt.surfaceId,
          tileSizeId: pt.tileSizeId,
        },
        output: { patternFactor },
      });

      const slabFactor = pt.tileType === 'SLAB' ? 8 : 0;
      const computed = clampPercent(base + patternFactor + slabFactor);

      rules.push({
        ruleId: 'SLAB_FACTOR',
        input: { tileType: pt.tileType },
        output: { slabFactor },
      });

      const key = projectTileKey(pt.surfaceId, pt.tileSizeId);
      wastagePercentByProjectTileKey[key] = computed;
      wastageSourceByProjectTileKey[key] = pt.patternOverride
        ? 'SURFACE_PATTERN_OVERRIDE'
        : 'PATTERN_BASED';

      if (typeof pt.projectTileWastagePercent === 'number') {
        const override = clampPercent(pt.projectTileWastagePercent);
        if (override > 0) {
          wastagePercentByProjectTileKey[key] = override;
          wastageSourceByProjectTileKey[key] = 'PROJECT_TILE_OVERRIDE';
          rules.push({
            ruleId: 'PROJECT_TILE_OVERRIDE',
            input: {
              surfaceId: pt.surfaceId,
              tileSizeId: pt.tileSizeId,
              projectTileWastagePercent: pt.projectTileWastagePercent,
            },
            output: { applied: override },
          });
        }
      }
    }

    if (typeof params.dealerWastagePercent === 'number') {
      const overridden = clampPercent(params.dealerWastagePercent);
      for (const key of Object.keys(wastagePercentByProjectTileKey)) {
        if (wastageSourceByProjectTileKey[key] === 'PROJECT_TILE_OVERRIDE') {
          continue;
        }
        wastagePercentByProjectTileKey[key] = overridden;
        wastageSourceByProjectTileKey[key] = 'DEALER_OVERRIDE';
      }

      rules.push({
        ruleId: 'DEALER_OVERRIDE',
        input: { dealerWastagePercent: params.dealerWastagePercent },
        output: { applied: overridden },
      });

      return {
        wastagePercentByProjectTileKey,
        wastageSourceByProjectTileKey,
        rules,
        overrides: {
          dealerOverrideApplied: true,
          dealerWastagePercent: overridden,
        },
      };
    }

    return {
      wastagePercentByProjectTileKey,
      wastageSourceByProjectTileKey,
      rules,
      overrides: { dealerOverrideApplied: false },
    };
  }
}

function projectTileKey(surfaceId: string, tileSizeId: string): string {
  return `${surfaceId}:${tileSizeId}`;
}

function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 0;
  if (value < 0) return 0;
  if (value > 80) return 80;
  return Math.round(value * 100) / 100;
}
