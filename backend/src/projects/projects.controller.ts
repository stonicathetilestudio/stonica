import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CompanyScopeGuard } from '../auth/company-scope.guard';
import { Permissions } from '../auth/permissions.decorator';
import { Permission } from '../auth/permissions';
import { SaasLimits } from '../billing/saas-limits.decorator';
import { CreateProjectDto } from './dto/create-project.dto';
import { CreateRoomDto } from './dto/create-room.dto';
import { CreateSurfaceDto } from './dto/create-surface.dto';
import { CreateSurfaceOpeningDto } from './dto/create-surface-opening.dto';
import { SelectTileDto } from './dto/select-tile.dto';
import { ProjectsService } from './projects.service';

@UseGuards(JwtAuthGuard, CompanyScopeGuard)
@Controller('projects')
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  @Get()
  listProjects() {
    return this.projects.listProjects();
  }

  @Get(':projectId/versions')
  listVersions(@Param('projectId') projectId: string) {
    return this.projects.listProjectVersions(projectId);
  }

  @Get(':projectId/versions/:versionCreatedAt')
  getVersionSnapshot(
    @Param('projectId') projectId: string,
    @Param('versionCreatedAt') versionCreatedAt: string,
  ) {
    const decoded = decodeURIComponent(versionCreatedAt);
    const dt = new Date(decoded);
    return this.projects.getProjectVersionSnapshot(projectId, dt);
  }

  @Get(':projectId')
  getProject(@Param('projectId') projectId: string) {
    return this.projects.getProject(projectId);
  }

  @Post()
  @Permissions(Permission.ESTIMATES_RUN)
  @SaasLimits({ type: 'MAX_PROJECTS' })
  createProject(@Body() dto: CreateProjectDto) {
    return this.projects.createProject(dto);
  }

  @Post(':projectId/rooms')
  @Permissions(Permission.ESTIMATES_RUN)
  addRoom(@Param('projectId') projectId: string, @Body() dto: CreateRoomDto) {
    return this.projects.addRoom(projectId, dto);
  }

  @Post('rooms/:roomId/surfaces')
  @Permissions(Permission.ESTIMATES_RUN)
  addSurface(@Param('roomId') roomId: string, @Body() dto: CreateSurfaceDto) {
    return this.projects.addSurface(roomId, dto);
  }

  @Post('surfaces/:surfaceId/tiles')
  @Permissions(Permission.ESTIMATES_RUN)
  selectTile(
    @Param('surfaceId') surfaceId: string,
    @Body() dto: SelectTileDto,
  ) {
    return this.projects.selectTile(surfaceId, dto);
  }

  @Get('surfaces/:surfaceId/openings')
  listOpenings(@Param('surfaceId') surfaceId: string) {
    return this.projects.listSurfaceOpenings(surfaceId);
  }

  @Post('surfaces/:surfaceId/openings')
  @Permissions(Permission.ESTIMATES_RUN)
  addOpening(
    @Param('surfaceId') surfaceId: string,
    @Body() dto: CreateSurfaceOpeningDto,
  ) {
    return this.projects.addSurfaceOpening(surfaceId, dto);
  }
}
