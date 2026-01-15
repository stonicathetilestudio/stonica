import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { AuthenticatedUser } from './auth.types';
import { PrismaService } from '../prisma/prisma.service';
import { RequestContextService } from '../request-context/request-context.service';
import { CompanyStatus } from '@prisma/client';

@Injectable()
export class CompanyScopeGuard implements CanActivate {
  constructor(
    private readonly prisma: PrismaService,
    private readonly requestContext: RequestContextService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context
      .switchToHttp()
      .getRequest<{ user?: AuthenticatedUser }>();
    const user = req.user;

    if (!user?.companyId || !user.userId || !user.sessionId) {
      throw new UnauthorizedException('Missing authenticated user');
    }

    const ctx = this.requestContext.get();
    if (!ctx?.companyId || !ctx.userId || !ctx.sessionId) {
      throw new UnauthorizedException('Missing request context');
    }

    if (
      ctx.companyId !== user.companyId ||
      ctx.userId !== user.userId ||
      ctx.sessionId !== user.sessionId
    ) {
      throw new ForbiddenException('Company scope mismatch');
    }

    const dbUser = await this.prisma.user.findUnique({
      where: { companyId_id: { companyId: user.companyId, id: user.userId } },
      select: { isActive: true },
    });

    if (!dbUser?.isActive) {
      throw new UnauthorizedException('User inactive');
    }

    const session = await this.prisma.userSession.findUnique({
      where: {
        companyId_id: { companyId: user.companyId, id: user.sessionId },
      },
      select: { revokedAt: true, expiresAt: true },
    });

    if (!session) {
      throw new UnauthorizedException('Session not found');
    }

    if (session.revokedAt) {
      throw new UnauthorizedException('Session revoked');
    }

    const now = new Date();
    if (session.expiresAt <= now) {
      throw new UnauthorizedException('Session expired');
    }

    const company = await this.prisma.company.findUnique({
      where: { id: user.companyId },
      select: { status: true },
    });

    if (company?.status && company.status !== CompanyStatus.ACTIVE) {
      throw new ForbiddenException('Company is not active');
    }

    return true;
  }
}
