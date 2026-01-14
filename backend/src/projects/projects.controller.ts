import { Body, Controller, Param, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CompanyScopeGuard } from '../auth/company-scope.guard';
import { CreateProjectDto } from './dto/create-project.dto';
import { CreateRoomDto } from './dto/create-room.dto';
import { CreateSurfaceDto } from './dto/create-surface.dto';
import { SelectTileDto } from './dto/select-tile.dto';
import { ProjectsService } from './projects.service';

@UseGuards(JwtAuthGuard, CompanyScopeGuard)
@Controller('projects')
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  @Post()
  createProject(@Body() dto: CreateProjectDto) {
    return this.projects.createProject(dto);
  }

  @Post(':projectId/rooms')
  addRoom(@Param('projectId') projectId: string, @Body() dto: CreateRoomDto) {
    return this.projects.addRoom(projectId, dto);
  }

  @Post('rooms/:roomId/surfaces')
  addSurface(@Param('roomId') roomId: string, @Body() dto: CreateSurfaceDto) {
    return this.projects.addSurface(roomId, dto);
  }

  @Post('surfaces/:surfaceId/tiles')
  selectTile(
    @Param('surfaceId') surfaceId: string,
    @Body() dto: SelectTileDto,
  ) {
    return this.projects.selectTile(surfaceId, dto);
  }
}
