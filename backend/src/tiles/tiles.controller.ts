import { Body, Controller, Param, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CompanyScopeGuard } from '../auth/company-scope.guard';
import { CreateTileDto } from './dto/create-tile.dto';
import { CreateTileSizeDto } from './dto/create-tile-size.dto';
import { SetTilePriceDto } from './dto/set-tile-price.dto';
import { SetStockDto } from './dto/set-stock.dto';
import { TilesService } from './tiles.service';

@UseGuards(JwtAuthGuard, CompanyScopeGuard)
@Controller('tiles')
export class TilesController {
  constructor(private readonly tiles: TilesService) {}

  @Post()
  create(@Body() dto: CreateTileDto) {
    return this.tiles.createTile(dto);
  }

  @Post(':tileId/sizes')
  addSize(@Param('tileId') tileId: string, @Body() dto: CreateTileSizeDto) {
    return this.tiles.addSize(tileId, dto);
  }

  @Post('sizes/:tileSizeId/price')
  setPrice(
    @Param('tileSizeId') tileSizeId: string,
    @Body() dto: SetTilePriceDto,
  ) {
    return this.tiles.setPrice(tileSizeId, dto);
  }

  @Post('sizes/:tileSizeId/stock')
  setStock(@Param('tileSizeId') tileSizeId: string, @Body() dto: SetStockDto) {
    return this.tiles.setStock(tileSizeId, dto);
  }
}
