import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CompanyScopeGuard } from '../auth/company-scope.guard';
import { Permissions } from '../auth/permissions.decorator';
import { Permission } from '../auth/permissions';
import { CreateTileDto } from './dto/create-tile.dto';
import { CreateTileSizeDto } from './dto/create-tile-size.dto';
import { CreateTileBatchDto } from './dto/create-tile-batch.dto';
import { SetTilePriceDto } from './dto/set-tile-price.dto';
import { SetBatchStockDto } from './dto/set-batch-stock.dto';
import { SetStockDto } from './dto/set-stock.dto';
import { TilesService } from './tiles.service';

@UseGuards(JwtAuthGuard, CompanyScopeGuard)
@Controller('tiles')
export class TilesController {
  constructor(private readonly tiles: TilesService) {}

  @Get()
  listTiles() {
    return this.tiles.listTiles();
  }

  @Get('sizes/:tileSizeId/batches')
  listBatches(@Param('tileSizeId') tileSizeId: string) {
    return this.tiles.listBatchesForTileSize(tileSizeId);
  }

  @Get(':tileId/sizes')
  listSizes(@Param('tileId') tileId: string) {
    return this.tiles.listSizes(tileId);
  }

  @Get(':tileId')
  getTile(@Param('tileId') tileId: string) {
    return this.tiles.getTile(tileId);
  }

  @Post()
  @Permissions(Permission.TILES_WRITE)
  create(@Body() dto: CreateTileDto) {
    return this.tiles.createTile(dto);
  }

  @Post(':tileId/sizes')
  @Permissions(Permission.TILES_WRITE)
  addSize(@Param('tileId') tileId: string, @Body() dto: CreateTileSizeDto) {
    return this.tiles.addSize(tileId, dto);
  }

  @Post('sizes/:tileSizeId/price')
  @Permissions(Permission.STOCK_WRITE)
  setPrice(
    @Param('tileSizeId') tileSizeId: string,
    @Body() dto: SetTilePriceDto,
  ) {
    return this.tiles.setPrice(tileSizeId, dto);
  }

  @Post('sizes/:tileSizeId/stock')
  @Permissions(Permission.STOCK_WRITE)
  setStock(@Param('tileSizeId') tileSizeId: string, @Body() dto: SetStockDto) {
    return this.tiles.setStock(tileSizeId, dto);
  }

  @Post('sizes/:tileSizeId/batches')
  @Permissions(Permission.TILES_WRITE)
  createBatch(
    @Param('tileSizeId') tileSizeId: string,
    @Body() dto: CreateTileBatchDto,
  ) {
    return this.tiles.createBatch(tileSizeId, dto);
  }

  @Post('batches/:tileBatchId/stock')
  @Permissions(Permission.STOCK_WRITE)
  setBatchStock(
    @Param('tileBatchId') tileBatchId: string,
    @Body() dto: SetBatchStockDto,
  ) {
    return this.tiles.setBatchStock(tileBatchId, dto);
  }
}
