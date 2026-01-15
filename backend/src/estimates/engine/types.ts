export const PATTERN_TYPES = ['NORMAL', 'BOOKMATCH', 'HERRINGBONE'] as const;
export type PatternType = (typeof PATTERN_TYPES)[number];

export const TAX_MODES = ['INCLUDED', 'EXCLUDED'] as const;
export type TaxMode = (typeof TAX_MODES)[number];

export const TAX_SCOPES = ['MATERIAL_ONLY', 'MATERIAL_AND_LABOUR'] as const;
export type TaxScope = (typeof TAX_SCOPES)[number];

export const PRICING_UNITS = ['PER_UNIT', 'PER_BOX'] as const;
export type PricingUnit = (typeof PRICING_UNITS)[number];

export const TILE_TYPES = ['TILE', 'SLAB'] as const;
export type TileType = (typeof TILE_TYPES)[number];

export type EstimateInput = {
  projectId: string;
  pattern: PatternType;
  dealerWastagePercent?: number;
  transport?: number;
  taxPercent?: number;
  taxMode?: TaxMode;
  taxScope?: TaxScope;
};

export type DecimalLike = { toNumber: () => number } | string | number;

export function toNumber(value: DecimalLike): number {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') return Number(value);
  return value.toNumber();
}

export type SurfaceGeometryUsed = {
  surfaceId: string;
  roomId: string;
  type: string;
  area: number;
  grossArea: number;
  openingsArea: number;
};

export type SurfaceIntelligenceResult = {
  projectNetArea: number;
  netAreaBySurfaceId: Record<string, number>;
  geometryUsed: {
    surfaces: SurfaceGeometryUsed[];
  };
};

export type WastageRuleAudit = {
  ruleId: string;
  input: Record<string, unknown>;
  output: Record<string, unknown>;
};

export type PatternWastageResult = {
  wastagePercentByProjectTileKey: Record<string, number>;
  wastageSourceByProjectTileKey: Record<
    string,
    | 'PROJECT_TILE_OVERRIDE'
    | 'DEALER_OVERRIDE'
    | 'PATTERN_BASED'
    | 'SURFACE_PATTERN_OVERRIDE'
  >;
  rules: WastageRuleAudit[];
  overrides: {
    dealerOverrideApplied: boolean;
    dealerWastagePercent?: number;
  };
};

export type InventoryValidationIssue = {
  code: string;
  message: string;
  data?: Record<string, unknown>;
};

export type InventorySnapshotItem = {
  tileSizeId: string;
  tileId: string;
  tileType: TileType;
  tileBatchId?: string | null;
  batchCode?: string | null;
  shadeCode?: string | null;
  pricePerUnit: number;
  priceRecordId: string;
  priceCreatedAtIso: string | null;
  pricingUnit: PricingUnit;
  currency: string;
  unitsPerBox: number | null;
  coveragePerBox: number | null;
  minOrderBoxes: number | null;
  stockAvailableUnits: number | null;
};

export type InventoryValidationResult = {
  ok: boolean;
  issues: InventoryValidationIssue[];
  snapshot: InventorySnapshotItem[];
};

export type CostBreakdown = {
  tileCost: number;
  adhesive: number;
  grout: number;
  skirting: number;
  labour: number;
  transport: number;
  tax: number;
  total: number;
  requiredBoxesByTileSizeId?: Record<string, number | null>;
  procurementUnitsByTileSizeId?: Record<string, number>;
  unitsByTileSizeId: Record<string, number>;
};

export type RiskAssumptionsResult = {
  riskFlags: string[];
  installationAssumptions: string[];
  materialAssumptions: string[];
  legalDisclaimers: string[];
};

export type ConfidenceResult = {
  score: number;
  rules: Array<{ ruleId: string; delta: number; reason: string }>;
};

export type HumanReadableEstimate = {
  projectId: string;
  rooms: Array<{
    roomId: string;
    name: string;
    surfaces: Array<{
      surfaceId: string;
      type: string;
      area: number;
      tiles: Array<{
        tileSizeId: string;
        tileId: string;
        tileName: string;
        tileType: TileType;
        tileBatchId?: string | null;
        batchCode?: string | null;
        shadeCode?: string | null;
        sizeLabel: string;
        coverage: number;
        wastagePercent: number;
        wastageSource:
          | 'PROJECT_TILE_OVERRIDE'
          | 'DEALER_OVERRIDE'
          | 'PATTERN_BASED';
        requiredUnits: number;
        requiredBoxes?: number | null;
        procurementUnits: number;
        unitPrice: number;
        pricingUnit: PricingUnit;
        currency: string;
        unitsPerBox?: number | null;
        minOrderBoxes?: number | null;
        materialCost: number;
      }>;
    }>;
  }>;
  totals: {
    tileCost: number;
    adhesive: number;
    grout: number;
    skirting: number;
    labour: number;
    transport: number;
    tax: number;
    total: number;
  };
  risks: {
    riskFlags: string[];
    installationAssumptions: string[];
    materialAssumptions: string[];
    legalDisclaimers: string[];
  };
  confidenceScore: number;
};

export type EstimateOutput = {
  projectId: string;
  pattern: PatternType;
  surfaceIntelligence: SurfaceIntelligenceResult;
  wastage: PatternWastageResult;
  inventory: InventoryValidationResult;
  cost: CostBreakdown;
  risk: RiskAssumptionsResult;
  confidence: ConfidenceResult;
  machineReadable: {
    json: Record<string, unknown>;
  };
  humanReadable: HumanReadableEstimate;
  version: {
    createdAt: string;
  };
};
