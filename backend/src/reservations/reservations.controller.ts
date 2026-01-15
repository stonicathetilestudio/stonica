import { Body, Controller, Param, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CompanyScopeGuard } from '../auth/company-scope.guard';
import { Permissions } from '../auth/permissions.decorator';
import { Permission } from '../auth/permissions';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { ReservationsService } from './reservations.service';

@UseGuards(JwtAuthGuard, CompanyScopeGuard)
@Controller('reservations')
export class ReservationsController {
  constructor(private readonly reservations: ReservationsService) {}

  @Post()
  @Permissions(Permission.STOCK_WRITE)
  create(@Body() dto: CreateReservationDto) {
    return this.reservations.create(dto);
  }

  @Post(':reservationId/release')
  @Permissions(Permission.STOCK_WRITE)
  release(@Param('reservationId') reservationId: string) {
    return this.reservations.release(reservationId);
  }
}
