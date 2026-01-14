import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RequestContextService } from '../request-context/request-context.service';
import { CreateTileDto } from './dto/create-tile.dto';
import { CreateTileSizeDto } from './dto/create-tile-size.dto';
import { SetTilePriceDto } from './dto/set-tile-price.dto';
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

  private getCompanyIdOrThrow(): string {
    const ctx = this.requestContext.get();
    if (!ctx?.companyId) {
      throw new BadRequestException('Missing company context');
    }
    return ctx.companyId;
  }
}
