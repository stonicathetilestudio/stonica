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
    }>;
  }): SurfaceIntelligenceResult {
    const netAreaBySurfaceId: Record<string, number> = {};

    const surfaces = params.surfaces.map((s) => {
      const area = toNumber(s.area);
      netAreaBySurfaceId[s.id] = area;
      return {
        surfaceId: s.id,
        roomId: s.roomId,
        type: s.type,
        area,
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
