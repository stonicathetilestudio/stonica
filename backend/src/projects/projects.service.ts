import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RequestContextService } from '../request-context/request-context.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { CreateRoomDto } from './dto/create-room.dto';
import { CreateSurfaceDto } from './dto/create-surface.dto';
import { SelectTileDto } from './dto/select-tile.dto';

@Injectable()
export class ProjectsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly requestContext: RequestContextService,
  ) {}

  async createProject(dto: CreateProjectDto) {
    const companyId = this.getCompanyIdOrThrow();
    return this.prisma.project.create({
      data: {
        companyId,
        clientName: dto.clientName,
        status: dto.status ?? 'DRAFT',
      },
      select: { id: true, clientName: true, status: true, createdAt: true },
    });
  }

  async addRoom(projectId: string, dto: CreateRoomDto) {
    const companyId = this.getCompanyIdOrThrow();
    try {
      return await this.prisma.room.create({
        data: {
          companyId,
          projectId,
          name: dto.name,
        },
        select: { id: true, projectId: true, name: true },
      });
    } catch {
      throw new BadRequestException('Unable to add room');
    }
  }

  async addSurface(roomId: string, dto: CreateSurfaceDto) {
    const companyId = this.getCompanyIdOrThrow();
    try {
      return await this.prisma.surface.create({
        data: {
          companyId,
          roomId,
          type: dto.type,
          area: dto.area,
        },
        select: { id: true, roomId: true, type: true, area: true },
      });
    } catch {
      throw new BadRequestException('Unable to add surface');
    }
  }

  async selectTile(surfaceId: string, dto: SelectTileDto) {
    const companyId = this.getCompanyIdOrThrow();
    try {
      return await this.prisma.projectTile.upsert({
        where: {
          companyId_surfaceId_tileSizeId: {
            companyId,
            surfaceId,
            tileSizeId: dto.tileSizeId,
          },
        },
        create: {
          companyId,
          surfaceId,
          tileSizeId: dto.tileSizeId,
          wastagePercent: dto.wastagePercent ?? 0,
        },
        update: {
          wastagePercent: dto.wastagePercent ?? 0,
        },
        select: { surfaceId: true, tileSizeId: true, wastagePercent: true },
      });
    } catch {
      throw new BadRequestException('Unable to select tile');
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
