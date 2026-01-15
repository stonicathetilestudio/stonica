import { Injectable } from '@nestjs/common';
import { DecimalLike, SurfaceIntelligenceResult, toNumber } from './types';

@Injectable()
export class SurfaceIntelligenceService {
  compute(params: {
    surfaces: Array<{
      id: string;
      roomId: string;
      type: string;
      area: DecimalLike;
      width?: DecimalLike | null;
      height?: DecimalLike | null;
      openings?: Array<{ area: DecimalLike }>;
    }>;
  }): SurfaceIntelligenceResult {
    const netAreaBySurfaceId: Record<string, number> = {};

    const surfaces = params.surfaces.map((s) => {
      const width =
        s.width !== undefined && s.width !== null ? toNumber(s.width) : null;
      const height =
        s.height !== undefined && s.height !== null ? toNumber(s.height) : null;

      const grossArea =
        width !== null && height !== null && width > 0 && height > 0
          ? width * height
          : toNumber(s.area);

      const openingsArea = (s.openings ?? []).reduce(
        (sum, o) => sum + toNumber(o.area),
        0,
      );

      const netArea = Math.max(0, grossArea - openingsArea);

      netAreaBySurfaceId[s.id] = netArea;
      return {
        surfaceId: s.id,
        roomId: s.roomId,
        type: s.type,
        area: netArea,
        grossArea,
        openingsArea,
      };
    });

    const projectNetArea = Object.values(netAreaBySurfaceId).reduce(
      (a, b) => a + b,
      0,
    );

    return {
      projectNetArea,
      netAreaBySurfaceId,
      geometryUsed: { surfaces },
    };
  }
}
