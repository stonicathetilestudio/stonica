import { Injectable } from '@nestjs/common';
import { ConfidenceResult } from './types';

@Injectable()
export class ConfidenceService {
  compute(params: {
    dealerOverrideApplied: boolean;
    inventoryIssues: Array<{ code: string }>;
    geometryHasOnlyArea: boolean;
    pattern: string;
  }): ConfidenceResult {
    let score = 100;
    const rules: ConfidenceResult['rules'] = [];

    if (params.dealerOverrideApplied) {
      score -= 20;
      rules.push({
        ruleId: 'MANUAL_OVERRIDE',
        delta: -20,
        reason: 'Dealer wastage override reduces confidence',
      });
    }

    if (params.inventoryIssues.some((i) => i.code === 'MISSING_STOCK')) {
      score -= 30;
      rules.push({
        ruleId: 'MISSING_STOCK',
        delta: -30,
        reason: 'Stock not fully validated',
      });
    }

    if (params.inventoryIssues.some((i) => i.code === 'MISSING_PRICE')) {
      score -= 25;
      rules.push({
        ruleId: 'MISSING_PRICE',
        delta: -25,
        reason: 'Price not fully validated',
      });
    }

    if (
      params.inventoryIssues.some((i) => i.code === 'PRICE_VALIDITY_UNKNOWN')
    ) {
      score -= 10;
      rules.push({
        ruleId: 'PRICE_VALIDITY_UNKNOWN',
        delta: -10,
        reason: 'Price validity window cannot be determined',
      });
    }

    if (params.inventoryIssues.some((i) => i.code === 'PACKAGING_UNKNOWN')) {
      score -= 10;
      rules.push({
        ruleId: 'PACKAGING_UNKNOWN',
        delta: -10,
        reason: 'Packaging (box) metadata missing for one or more items',
      });
    }

    if (
      params.inventoryIssues.some((i) => i.code === 'BATCH_SHADE_NOT_TRACKED')
    ) {
      score -= 10;
      rules.push({
        ruleId: 'BATCH_SHADE_UNKNOWN',
        delta: -10,
        reason: 'Batch/shade consistency cannot be validated (model missing)',
      });
    }

    if (params.geometryHasOnlyArea) {
      score -= 20;
      rules.push({
        ruleId: 'GEOMETRY_SIMPLIFIED',
        delta: -20,
        reason: 'Geometry is simplified to area only',
      });
    }

    if (params.pattern === 'HERRINGBONE') {
      score -= 15;
      rules.push({
        ruleId: 'PATTERN_HERRINGBONE',
        delta: -15,
        reason: 'High pattern complexity',
      });
    }

    if (params.pattern === 'BOOKMATCH') {
      score -= 12;
      rules.push({
        ruleId: 'PATTERN_BOOKMATCH',
        delta: -12,
        reason: 'Pattern complexity',
      });
    }

    if (score < 0) score = 0;
    if (score > 100) score = 100;

    return { score, rules };
  }
}
