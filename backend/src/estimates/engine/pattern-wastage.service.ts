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
    }>;
  }): PatternWastageResult {
    const rules: WastageRuleAudit[] = [];

    const base = clampPercent(params.companyDefaultWastagePercent);

    const patternFactor = (() => {
      switch (params.pattern) {
        case 'BOOKMATCH':
          return 12;
        case 'HERRINGBONE':
          return 15;
        case 'NORMAL':
        default:
          return 0;
      }
    })();

    rules.push({
      ruleId: 'BASE_COMPANY_DEFAULT',
      input: { companyDefaultWastagePercent: base },
      output: { base },
    });

    rules.push({
      ruleId: 'PATTERN_FACTOR',
      input: { pattern: params.pattern },
      output: { patternFactor },
    });

    const wastagePercentByProjectTileKey: Record<string, number> = {};

    for (const pt of params.projectTiles) {
      const slabFactor = pt.tileType === 'SLAB' ? 8 : 0;
      const computed = clampPercent(base + patternFactor + slabFactor);

      rules.push({
        ruleId: 'SLAB_FACTOR',
        input: { tileType: pt.tileType },
        output: { slabFactor },
      });

      const key = projectTileKey(pt.surfaceId, pt.tileSizeId);
      wastagePercentByProjectTileKey[key] = computed;
    }

    if (typeof params.dealerWastagePercent === 'number') {
      const overridden = clampPercent(params.dealerWastagePercent);
      for (const key of Object.keys(wastagePercentByProjectTileKey)) {
        wastagePercentByProjectTileKey[key] = overridden;
      }

      rules.push({
        ruleId: 'DEALER_OVERRIDE',
        input: { dealerWastagePercent: params.dealerWastagePercent },
        output: { applied: overridden },
      });

      return {
        wastagePercentByProjectTileKey,
        rules,
        overrides: {
          dealerOverrideApplied: true,
          dealerWastagePercent: overridden,
        },
      };
    }

    return {
      wastagePercentByProjectTileKey,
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
