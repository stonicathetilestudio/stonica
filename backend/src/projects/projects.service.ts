import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { RequestContextService } from '../request-context/request-context.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { CreateRoomDto } from './dto/create-room.dto';
import { CreateSurfaceDto } from './dto/create-surface.dto';
import { CreateSurfaceOpeningDto } from './dto/create-surface-opening.dto';
import { SelectTileDto } from './dto/select-tile.dto';
import { BillingService } from '../billing/billing.service';

@Injectable()
export class ProjectsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly requestContext: RequestContextService,
    private readonly billing: BillingService,
  ) {}

  async createProject(dto: CreateProjectDto) {
    await this.billing.assertCanCreateProject();

    const companyId = this.getCompanyIdOrThrow();
    const created = await this.prisma.project.create({
      data: {
        companyId,
        clientName: dto.clientName,
        status: dto.status ?? 'DRAFT',
      },
      select: { id: true, clientName: true, status: true, createdAt: true },
    });

    await this.billing.incrementProjectsCreated();
    return created;
  }

  async listProjects() {
    const companyId = this.getCompanyIdOrThrow();
    return this.prisma.project.findMany({
      where: { companyId },
      orderBy: { createdAt: 'desc' },
      select: { id: true, clientName: true, status: true, createdAt: true },
    });
  }

  async getProject(projectId: string) {
    const companyId = this.getCompanyIdOrThrow();

    type ProjectRow = Prisma.ProjectGetPayload<{
      select: {
        id: true;
        clientName: true;
        status: true;
        createdAt: true;
        rooms: {
          select: {
            id: true;
            name: true;
            surfaces: {
              select: {
                id: true;
                type: true;
                area: true;
                width: true;
                height: true;
                patternOverride: true;
                orientationDeg: true;
                openings: {
                  select: {
                    id: true;
                    type: true;
                    area: true;
                    width: true;
                    height: true;
                  };
                  orderBy: { createdAt: 'desc' };
                };
                tiles: {
                  select: {
                    surfaceId: true;
                    tileSizeId: true;
                    tileBatchId: true;
                    wastagePercent: true;
                    tileBatch: {
                      select: { id: true; batchCode: true; shadeCode: true };
                    };
                    tileSize: {
                      select: {
                        id: true;
                        width: true;
                        height: true;
                        coverage: true;
                        tile: {
                          select: {
                            id: true;
                            name: true;
                            type: true;
                            brand: true;
                            collection: true;
                            finish: true;
                          };
                        };
                      };
                    };
                  };
                };
              };
            };
          };
        };
      };
    }>;

    const project: ProjectRow | null = await this.prisma.project.findUnique({
      where: { companyId_id: { companyId, id: projectId } },
      select: {
        id: true,
        clientName: true,
        status: true,
        createdAt: true,
        rooms: {
          select: {
            id: true,
            name: true,
            surfaces: {
              select: {
                id: true,
                type: true,
                area: true,
                width: true,
                height: true,
                patternOverride: true,
                orientationDeg: true,
                openings: {
                  select: {
                    id: true,
                    type: true,
                    area: true,
                    width: true,
                    height: true,
                  },
                  orderBy: { createdAt: 'desc' },
                },
                tiles: {
                  select: {
                    surfaceId: true,
                    tileSizeId: true,
                    tileBatchId: true,
                    wastagePercent: true,
                    tileBatch: {
                      select: { id: true, batchCode: true, shadeCode: true },
                    },
                    tileSize: {
                      select: {
                        id: true,
                        width: true,
                        height: true,
                        coverage: true,
                        tile: {
                          select: {
                            id: true,
                            name: true,
                            type: true,
                            brand: true,
                            collection: true,
                            finish: true,
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!project) {
      throw new BadRequestException('Project not found');
    }

    return project;
  }

  async listProjectVersions(projectId: string) {
    const companyId = this.getCompanyIdOrThrow();
    return this.prisma.version.findMany({
      where: { companyId, projectId },
      orderBy: { createdAt: 'desc' },
      select: {
        createdAt: true,
        estimateRuns: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: {
            id: true,
            status: true,
            confidenceScore: true,
            pattern: true,
            createdAt: true,
          },
        },
      },
    });
  }

  async getProjectVersionSnapshot(projectId: string, versionCreatedAt: Date) {
    const companyId = this.getCompanyIdOrThrow();
    const version = await this.prisma.version.findUnique({
      where: {
        companyId_projectId_createdAt: {
          companyId,
          projectId,
          createdAt: versionCreatedAt,
        },
      },
      select: { createdAt: true, snapshotJson: true },
    });
    if (!version) {
      throw new BadRequestException('Version not found');
    }
    return version;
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
          width: dto.width ?? null,
          height: dto.height ?? null,
          patternOverride: dto.patternOverride ?? null,
          orientationDeg: dto.orientationDeg ?? null,
        },
        select: {
          id: true,
          roomId: true,
          type: true,
          area: true,
          width: true,
          height: true,
          patternOverride: true,
          orientationDeg: true,
        },
      });
    } catch {
      throw new BadRequestException('Unable to add surface');
    }
  }

  listSurfaceOpenings(surfaceId: string) {
    const companyId = this.getCompanyIdOrThrow();
    return this.prisma.surfaceOpening.findMany({
      where: { companyId, surfaceId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        surfaceId: true,
        type: true,
        area: true,
        width: true,
        height: true,
        createdAt: true,
      },
    });
  }

  async addSurfaceOpening(surfaceId: string, dto: CreateSurfaceOpeningDto) {
    const companyId = this.getCompanyIdOrThrow();
    try {
      return await this.prisma.surfaceOpening.create({
        data: {
          companyId,
          surfaceId,
          type: dto.type,
          area: dto.area,
          width: dto.width ?? null,
          height: dto.height ?? null,
        },
        select: {
          id: true,
          surfaceId: true,
          type: true,
          area: true,
          width: true,
          height: true,
          createdAt: true,
        },
      });
    } catch {
      throw new BadRequestException('Unable to add surface opening');
    }
  }

  async selectTile(surfaceId: string, dto: SelectTileDto) {
    const companyId = this.getCompanyIdOrThrow();
    try {
      const tileBatchId = dto.tileBatchId ?? null;
      if (tileBatchId) {
        type BatchRow = Prisma.TileBatchGetPayload<{
          select: { id: true; tileSizeId: true };
        }>;

        const batch: BatchRow | null = await this.prisma.tileBatch.findUnique({
          where: { companyId_id: { companyId, id: tileBatchId } },
          select: { id: true, tileSizeId: true },
        });
        if (!batch) {
          throw new BadRequestException('Tile batch not found');
        }
        if (batch.tileSizeId !== dto.tileSizeId) {
          throw new BadRequestException('Tile batch does not match tile size');
        }
      }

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
          tileBatchId,
          wastagePercent: dto.wastagePercent ?? 0,
        },
        update: {
          tileBatchId,
          wastagePercent: dto.wastagePercent ?? 0,
        },
        select: {
          surfaceId: true,
          tileSizeId: true,
          tileBatchId: true,
          wastagePercent: true,
        },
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
