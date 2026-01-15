import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { RequestContextService } from '../request-context/request-context.service';
import { Role } from '../auth/roles';
import { Permission } from '../auth/permissions';
import { CreateStaffUserDto } from './dto/create-staff-user.dto';
import { BillingService } from '../billing/billing.service';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly requestContext: RequestContextService,
    private readonly billing: BillingService,
  ) {}

  async listUsers() {
    const ctx = this.requestContext.get();
    if (!ctx?.companyId) {
      throw new InternalServerErrorException('Missing company context');
    }

    const companyId = ctx.companyId;

    type UserRow = Prisma.UserGetPayload<{
      select: {
        id: true;
        email: true;
        name: true;
        role: true;
        isActive: true;
        createdAt: true;
        permissions: { select: { permission: true; createdAt: true } };
      };
    }>;

    const users: UserRow[] = await this.prisma.user.findMany({
      where: { companyId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
        createdAt: true,
        permissions: { select: { permission: true, createdAt: true } },
      },
    });

    return users.map((u) => ({
      ...u,
      permissions: (u.permissions ?? []).map((p) => p.permission),
    }));
  }

  async createStaff(dto: CreateStaffUserDto) {
    await this.billing.assertCanCreateUser();

    const ctx = this.requestContext.get();
    if (!ctx?.companyId) {
      throw new InternalServerErrorException('Missing company context');
    }

    const companyId = ctx.companyId;

    const email = dto.email.toLowerCase();
    const passwordHash = await bcrypt.hash(dto.password, 12);

    try {
      const user = await this.prisma.user.create({
        data: {
          companyId,
          email,
          passwordHash,
          name: dto.name ?? '',
          role: Role.STAFF,
          isActive: true,
        },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          isActive: true,
          createdAt: true,
        },
      });

      return user;
    } catch {
      throw new BadRequestException('Unable to create staff user');
    }
  }

  async disableUser(userId: string) {
    const ctx = this.requestContext.get();
    if (!ctx?.companyId) {
      throw new InternalServerErrorException('Missing company context');
    }

    const companyId = ctx.companyId;

    try {
      return await this.prisma.user.update({
        where: { companyId_id: { companyId, id: userId } },
        data: { isActive: false },
        select: { id: true, isActive: true },
      });
    } catch {
      throw new BadRequestException('Unable to disable user');
    }
  }

  async setPermissions(params: { userId: string; permissions: string[] }) {
    const ctx = this.requestContext.get();
    if (!ctx?.companyId) {
      throw new InternalServerErrorException('Missing company context');
    }

    const companyId = ctx.companyId;

    const allowed = new Set<string>(Object.values(Permission));
    const normalized = Array.from(new Set(params.permissions));

    for (const p of normalized) {
      if (!allowed.has(p)) {
        throw new BadRequestException('Invalid permission');
      }
    }

    const normalizedPermissions = normalized as Permission[];

    await this.prisma.transaction(async (tx) => {
      await tx.userPermission.deleteMany({
        where: { companyId, userId: params.userId },
      });

      if (normalized.length > 0) {
        await tx.userPermission.createMany({
          data: normalizedPermissions.map((permission) => ({
            companyId,
            userId: params.userId,
            permission,
          })),
        });
      }
    });

    type UpdatedUser = Prisma.UserGetPayload<{
      select: {
        id: true;
        email: true;
        name: true;
        role: true;
        isActive: true;
        permissions: { select: { permission: true } };
      };
    }>;

    const updated: UpdatedUser | null = await this.prisma.user.findUnique({
      where: { companyId_id: { companyId, id: params.userId } },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
        permissions: { select: { permission: true } },
      },
    });

    if (!updated) {
      throw new BadRequestException('User not found');
    }

    return {
      ...updated,
      permissions: (updated.permissions ?? []).map((p) => p.permission),
    };
  }
}
