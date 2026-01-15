import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { createHash, randomBytes } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { CompanyStatus, Prisma } from '@prisma/client';
import { RequestContextService } from '../request-context/request-context.service';
import { Role } from './roles';
import {
  TOKEN_TYPE_ACCESS,
  TOKEN_TYPE_REFRESH,
  type TokenType,
} from './auth.constants';
import type { JwtPayload } from './auth.types';

function sha256(input: string): string {
  return createHash('sha256').update(input).digest('hex');
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly requestContext: RequestContextService,
  ) {}

  async registerCompanyOwner(params: {
    companyName: string;
    companySlug: string;
    ownerEmail: string;
    ownerPassword: string;
  }) {
    try {
      const passwordHash = await bcrypt.hash(params.ownerPassword, 12);

      return await this.prisma.transaction(async (tx) => {
        const company = await tx.company.create({
          data: { name: params.companyName, slug: params.companySlug },
          select: { id: true, slug: true, name: true },
        });

        this.requestContext.set({ companyId: company.id });

        const owner = await tx.user.create({
          data: {
            companyId: company.id,
            email: params.ownerEmail.toLowerCase(),
            passwordHash,
            role: Role.OWNER,
            isActive: true,
          },
          select: { id: true, email: true, role: true, companyId: true },
        });

        const session = await this.createSession({
          companyId: owner.companyId,
          userId: owner.id,
          role: owner.role,
          tx,
        });

        return {
          company,
          owner,
          tokens: session.tokens,
        };
      });
    } catch {
      throw new BadRequestException('Unable to register company');
    }
  }

  async login(params: {
    companySlug: string;
    email: string;
    password: string;
  }) {
    const company = await this.prisma.company.findUnique({
      where: { slug: params.companySlug },
      select: { id: true, status: true },
    });
    if (!company) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (company.status !== CompanyStatus.ACTIVE) {
      throw new UnauthorizedException('Company is not active');
    }

    this.requestContext.set({ companyId: company.id });

    const user = await this.prisma.user.findUnique({
      where: {
        companyId_email: {
          companyId: company.id,
          email: params.email.toLowerCase(),
        },
      },
      select: {
        id: true,
        companyId: true,
        passwordHash: true,
        role: true,
        isActive: true,
      },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const ok = await bcrypt.compare(params.password, user.passwordHash);
    if (!ok) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const session = await this.createSession({
      companyId: user.companyId,
      userId: user.id,
      role: user.role as Role,
    });

    return session.tokens;
  }

  async refresh(refreshToken: string) {
    const secret = this.config.get<string>('JWT_REFRESH_SECRET', '');
    let payload: JwtPayload;
    try {
      payload = await this.jwt.verifyAsync<JwtPayload>(refreshToken, {
        secret,
      });
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }

    if (payload.type !== TOKEN_TYPE_REFRESH) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    this.requestContext.set({ companyId: payload.companyId });

    const company = await this.prisma.company.findUnique({
      where: { id: payload.companyId },
      select: { status: true },
    });
    if (company?.status && company.status !== CompanyStatus.ACTIVE) {
      throw new UnauthorizedException('Company is not active');
    }

    const session = await this.prisma.userSession.findUnique({
      where: {
        companyId_id: {
          companyId: payload.companyId,
          id: payload.sessionId,
        },
      },
      select: { refreshTokenHash: true, revokedAt: true, expiresAt: true },
    });

    if (
      !session ||
      session.revokedAt ||
      session.expiresAt.getTime() < Date.now()
    ) {
      throw new UnauthorizedException('Session expired');
    }

    if (sha256(refreshToken) !== session.refreshTokenHash) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const rotated = await this.rotateSession({
      companyId: payload.companyId,
      sessionId: payload.sessionId,
      userId: payload.sub,
      role: payload.role,
    });

    return rotated;
  }

  async logout(params: { companyId: string; sessionId: string }) {
    this.requestContext.set({ companyId: params.companyId });

    await this.prisma.userSession.update({
      where: {
        companyId_id: { companyId: params.companyId, id: params.sessionId },
      },
      data: { revokedAt: new Date() },
    });

    return { ok: true };
  }

  private async createSession(params: {
    companyId: string;
    userId: string;
    role: Role;
    tx?: Prisma.TransactionClient;
  }) {
    const sessionId = randomBytes(16).toString('hex');

    const refreshToken = await this.signJwt({
      sub: params.userId,
      companyId: params.companyId,
      role: params.role,
      sessionId,
      type: TOKEN_TYPE_REFRESH,
    });

    const refreshTtl = this.config.get<number>(
      'JWT_REFRESH_TTL_SECONDS',
      60 * 60 * 24 * 30,
    );
    const expiresAt = new Date(Date.now() + refreshTtl * 1000);

    this.requestContext.set({ companyId: params.companyId });

    const sessionClient = params.tx ?? this.prisma;
    const session = await sessionClient.userSession.create({
      data: {
        companyId: params.companyId,
        id: sessionId,
        userId: params.userId,
        refreshTokenHash: sha256(refreshToken),
        expiresAt,
      },
      select: { id: true },
    });

    const accessToken = await this.signJwt({
      sub: params.userId,
      companyId: params.companyId,
      role: params.role,
      sessionId: session.id,
      type: TOKEN_TYPE_ACCESS,
    });

    return {
      tokens: {
        accessToken,
        refreshToken,
      },
      sessionId: session.id,
    };
  }

  private async rotateSession(params: {
    companyId: string;
    sessionId: string;
    userId: string;
    role: Role;
  }) {
    const refreshToken = await this.signJwt({
      sub: params.userId,
      companyId: params.companyId,
      role: params.role,
      sessionId: params.sessionId,
      type: TOKEN_TYPE_REFRESH,
    });

    const refreshTtl = this.config.get<number>(
      'JWT_REFRESH_TTL_SECONDS',
      60 * 60 * 24 * 30,
    );
    const expiresAt = new Date(Date.now() + refreshTtl * 1000);

    await this.prisma.userSession.update({
      where: {
        companyId_id: { companyId: params.companyId, id: params.sessionId },
      },
      data: {
        refreshTokenHash: sha256(refreshToken),
        expiresAt,
        revokedAt: null,
      },
    });

    const accessToken = await this.signJwt({
      sub: params.userId,
      companyId: params.companyId,
      role: params.role,
      sessionId: params.sessionId,
      type: TOKEN_TYPE_ACCESS,
    });

    return { accessToken, refreshToken };
  }

  private async signJwt(payload: {
    sub: string;
    companyId: string;
    role: Role;
    sessionId: string;
    type: TokenType;
  }): Promise<string> {
    if (payload.type === TOKEN_TYPE_ACCESS) {
      const secret = this.config.get<string>('JWT_ACCESS_SECRET', '');
      const ttl = this.config.get<number>('JWT_ACCESS_TTL_SECONDS', 900);
      return this.jwt.signAsync(payload, { secret, expiresIn: ttl });
    }

    if (payload.type === TOKEN_TYPE_REFRESH) {
      const secret = this.config.get<string>('JWT_REFRESH_SECRET', '');
      const ttl = this.config.get<number>(
        'JWT_REFRESH_TTL_SECONDS',
        60 * 60 * 24 * 30,
      );
      return this.jwt.signAsync(payload, { secret, expiresIn: ttl });
    }

    throw new BadRequestException('Invalid token type');
  }
}
