import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { RequestContextService } from '../request-context/request-context.service';
import { CreateTileDto } from './dto/create-tile.dto';
import { CreateTileSizeDto } from './dto/create-tile-size.dto';
import { CreateTileBatchDto } from './dto/create-tile-batch.dto';
import { SetTilePriceDto } from './dto/set-tile-price.dto';
import { SetBatchStockDto } from './dto/set-batch-stock.dto';
import { SetStockDto } from './dto/set-stock.dto';

@Injectable()
export class TilesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly requestContext: RequestContextService,
  ) {}

  async createTile(dto: CreateTileDto) {
    const companyId = this.getCompanyIdOrThrow();
    return this.prisma.tile.create({
      data: {
        companyId,
        name: dto.name,
        type: dto.type,
        brand: dto.brand,
        collection: dto.collection,
        finish: dto.finish,
      },
      select: {
        id: true,
        name: true,
        type: true,
        brand: true,
        collection: true,
        finish: true,
      },
    });
  }

  async listTiles() {
    const companyId = this.getCompanyIdOrThrow();
    return this.prisma.tile.findMany({
      where: { companyId },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        type: true,
        brand: true,
        collection: true,
        finish: true,
      },
    });
  }

  async getTile(tileId: string) {
    const companyId = this.getCompanyIdOrThrow();

    type TileRow = Prisma.TileGetPayload<{
      select: {
        id: true;
        name: true;
        type: true;
        brand: true;
        collection: true;
        finish: true;
        sizes: {
          orderBy: { id: 'desc' };
          select: {
            id: true;
            width: true;
            height: true;
            coverage: true;
            unitsPerBox: true;
            coveragePerBox: true;
            minOrderBoxes: true;
            stock: { select: { availableUnits: true } };
            prices: {
              orderBy: { createdAt: 'desc' };
              take: 1;
              select: {
                id: true;
                pricePerUnit: true;
                pricingUnit: true;
                createdAt: true;
              };
            };
            batches: {
              orderBy: { createdAt: 'desc' };
              select: {
                id: true;
                batchCode: true;
                shadeCode: true;
                createdAt: true;
                stock: { select: { availableUnits: true } };
              };
            };
          };
        };
      };
    }>;

    const tile: TileRow | null = await this.prisma.tile.findUnique({
      where: { companyId_id: { companyId, id: tileId } },
      select: {
        id: true,
        name: true,
        type: true,
        brand: true,
        collection: true,
        finish: true,
        sizes: {
          orderBy: { id: 'desc' },
          select: {
            id: true,
            width: true,
            height: true,
            coverage: true,
            unitsPerBox: true,
            coveragePerBox: true,
            minOrderBoxes: true,
            stock: { select: { availableUnits: true } },
            prices: {
              orderBy: { createdAt: 'desc' },
              take: 1,
              select: {
                id: true,
                pricePerUnit: true,
                pricingUnit: true,
                createdAt: true,
              },
            },
            batches: {
              orderBy: { createdAt: 'desc' },
              select: {
                id: true,
                batchCode: true,
                shadeCode: true,
                createdAt: true,
                stock: { select: { availableUnits: true } },
              },
            },
          },
        },
      },
    });

    if (!tile) {
      throw new BadRequestException('Tile not found');
    }

    return tile;
  }

  async listSizes(tileId: string) {
    const companyId = this.getCompanyIdOrThrow();

    type TileSizeRow = Prisma.TileSizeGetPayload<{
      select: {
        id: true;
        tileId: true;
        width: true;
        height: true;
        coverage: true;
        unitsPerBox: true;
        coveragePerBox: true;
        minOrderBoxes: true;
        stock: { select: { availableUnits: true } };
        prices: {
          orderBy: { createdAt: 'desc' };
          take: 1;
          select: {
            id: true;
            pricePerUnit: true;
            pricingUnit: true;
            createdAt: true;
          };
        };
      };
    }>;

    const sizes: TileSizeRow[] = await this.prisma.tileSize.findMany({
      where: { companyId, tileId },
      orderBy: { id: 'desc' },
      select: {
        id: true,
        tileId: true,
        width: true,
        height: true,
        coverage: true,
        unitsPerBox: true,
        coveragePerBox: true,
        minOrderBoxes: true,
        stock: { select: { availableUnits: true } },
        prices: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: {
            id: true,
            pricePerUnit: true,
            pricingUnit: true,
            createdAt: true,
          },
        },
      },
    });

    return sizes;
  }

  async addSize(tileId: string, dto: CreateTileSizeDto) {
    const companyId = this.getCompanyIdOrThrow();
    try {
      return await this.prisma.tileSize.create({
        data: {
          companyId,
          tileId,
          width: dto.width,
          height: dto.height,
          coverage: dto.coverage,
        },
        select: {
          id: true,
          tileId: true,
          width: true,
          height: true,
          coverage: true,
        },
      });
    } catch {
      throw new BadRequestException('Unable to add tile size');
    }
  }

  async setPrice(tileSizeId: string, dto: SetTilePriceDto) {
    const companyId = this.getCompanyIdOrThrow();
    try {
      return await this.prisma.tilePrice.create({
        data: {
          companyId,
          tileSizeId,
          pricePerUnit: dto.pricePerUnit,
        },
        select: {
          id: true,
          tileSizeId: true,
          pricePerUnit: true,
          createdAt: true,
        },
      });
    } catch {
      throw new BadRequestException('Unable to set tile price');
    }
  }

  async setStock(tileSizeId: string, dto: SetStockDto) {
    const companyId = this.getCompanyIdOrThrow();
    try {
      return await this.prisma.stock.upsert({
        where: {
          companyId_tileSizeId: {
            companyId,
            tileSizeId,
          },
        },
        create: {
          companyId,
          tileSizeId,
          availableUnits: dto.availableUnits,
        },
        update: {
          availableUnits: dto.availableUnits,
        },
        select: { tileSizeId: true, availableUnits: true },
      });
    } catch {
      throw new BadRequestException('Unable to set stock');
    }
  }

  async createBatch(tileSizeId: string, dto: CreateTileBatchDto) {
    const companyId = this.getCompanyIdOrThrow();
    try {
      return await this.prisma.tileBatch.create({
        data: {
          companyId,
          tileSizeId,
          batchCode: dto.batchCode,
          shadeCode: dto.shadeCode,
        },
        select: {
          id: true,
          tileSizeId: true,
          batchCode: true,
          shadeCode: true,
          createdAt: true,
        },
      });
    } catch {
      throw new BadRequestException('Unable to create tile batch');
    }
  }

  async setBatchStock(tileBatchId: string, dto: SetBatchStockDto) {
    const companyId = this.getCompanyIdOrThrow();
    try {
      return await this.prisma.tileBatchStock.upsert({
        where: {
          companyId_tileBatchId: {
            companyId,
            tileBatchId,
          },
        },
        create: {
          companyId,
          tileBatchId,
          availableUnits: dto.availableUnits,
        },
        update: {
          availableUnits: dto.availableUnits,
        },
        select: { tileBatchId: true, availableUnits: true },
      });
    } catch {
      throw new BadRequestException('Unable to set batch stock');
    }
  }

  listBatchesForTileSize(tileSizeId: string) {
    const companyId = this.getCompanyIdOrThrow();
    return this.prisma.tileBatch.findMany({
      where: { companyId, tileSizeId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        tileSizeId: true,
        batchCode: true,
        shadeCode: true,
        createdAt: true,
        stock: { select: { availableUnits: true } },
      },
    });
  }

  private getCompanyIdOrThrow(): string {
    const ctx = this.requestContext.get();
    if (!ctx?.companyId) {
      throw new BadRequestException('Missing company context');
    }
    return ctx.companyId;
  }
}
