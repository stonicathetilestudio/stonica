import { Injectable } from '@nestjs/common';
import { RiskAssumptionsResult } from './types';

@Injectable()
export class RiskAssumptionsService {
  generate(params: {
    pattern: string;
    dealerOverrideApplied: boolean;
    inventoryIssues: Array<{ code: string }>;
    geometryHasOnlyArea: boolean;
    taxPercent?: number;
  }): RiskAssumptionsResult {
    const riskFlags: string[] = [];
    const installationAssumptions: string[] = [];
    const materialAssumptions: string[] = [];
    const legalDisclaimers: string[] = [];

    if (params.dealerOverrideApplied) {
      riskFlags.push('MANUAL_WASTAGE_OVERRIDE');
    }

    if (params.pattern !== 'NORMAL') {
      riskFlags.push('PATTERN_COMPLEXITY');
    }

    if (params.inventoryIssues.some((i) => i.code === 'MISSING_STOCK')) {
      riskFlags.push('STOCK_UNCERTAIN');
    }

    if (
      params.inventoryIssues.some((i) => i.code === 'BATCH_SHADE_NOT_TRACKED')
    ) {
      riskFlags.push('BATCH_SHADE_UNVERIFIED');
    }

    if (params.geometryHasOnlyArea) {
      riskFlags.push('GEOMETRY_SIMPLIFIED');
      installationAssumptions.push(
        'Areas are treated as net usable area because detailed geometry was not provided.',
      );
    }

    installationAssumptions.push(
      'Substrate condition, plumb/level tolerances, and site readiness are assumed suitable for installation.',
    );
    installationAssumptions.push(
      'All cutting, edge finishing, and surface preparation requirements are assumed standard unless specified.',
    );

    materialAssumptions.push(
      'Tile/slab prices are locked to the snapshot at estimate time; future pricing may change.',
    );

    if (typeof params.taxPercent === 'number') {
      materialAssumptions.push(
        'Tax is applied as a percentage on the computed subtotal as provided during estimation.',
      );
    } else {
      materialAssumptions.push('Tax is excluded unless explicitly provided.');
    }

    legalDisclaimers.push(
      'This estimate is indicative and subject to site verification and final measurement.',
    );
    legalDisclaimers.push(
      'STONICA is not liable for variance arising from undisclosed site conditions, pattern changes, or client-approved modifications.',
    );
    legalDisclaimers.push(
      'Batch/shade matching is subject to supplier availability; any mismatch risk is borne by the purchaser unless contractually agreed.',
    );

    return {
      riskFlags,
      installationAssumptions,
      materialAssumptions,
      legalDisclaimers,
    };
  }
}
