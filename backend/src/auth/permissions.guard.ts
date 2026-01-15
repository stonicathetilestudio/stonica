import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../prisma/prisma.service';
import { RequestContextService } from '../request-context/request-context.service';
import type { AuthenticatedUser } from './auth.types';
import { PERMISSIONS_KEY } from './permissions.decorator';
import type { Permission } from './permissions';
import { Role } from './roles';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
    private readonly requestContext: RequestContextService,
  ) {}

  private isRoleAllowedForPermission(
    role: string,
    permission: Permission,
  ): boolean {
    if (role === Role.OWNER) {
      return true;
    }

    if (role === Role.VIEWER) {
      return false;
    }

    switch (permission) {
      case 'TILES_WRITE':
      case 'STOCK_WRITE':
        return role === Role.MANAGER;
      case 'ESTIMATES_RUN':
      case 'PDF_GENERATE':
        return role === Role.MANAGER || role === Role.SALES;
      case 'USERS_MANAGE':
      case 'PERMISSIONS_MANAGE':
        return false;
      default:
        return false;
    }
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride<Permission[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!required || required.length === 0) {
      return true;
    }

    const request = context
      .switchToHttp()
      .getRequest<{ user?: AuthenticatedUser }>();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('Missing authenticated user');
    }

    if (user.role === Role.OWNER) {
      return true;
    }

    for (const perm of required) {
      if (!this.isRoleAllowedForPermission(user.role, perm)) {
        throw new ForbiddenException('Insufficient role');
      }
    }

    const ctx = this.requestContext.get();
    if (!ctx?.companyId || !ctx.userId) {
      throw new ForbiddenException('Missing request context');
    }

    const rows = await this.prisma.userPermission.findMany({
      where: { companyId: ctx.companyId, userId: ctx.userId },
      select: { permission: true },
    });

    const granted = new Set<string>(rows.map((r) => r.permission));

    for (const perm of required) {
      if (!granted.has(perm)) {
        throw new ForbiddenException('Insufficient permissions');
      }
    }

    return true;
  }
}
