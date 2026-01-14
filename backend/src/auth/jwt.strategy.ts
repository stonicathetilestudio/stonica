import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AUTH_STRATEGY_JWT, TOKEN_TYPE_ACCESS } from './auth.constants';
import type { JwtPayload, AuthenticatedUser } from './auth.types';
import { RequestContextService } from '../request-context/request-context.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, AUTH_STRATEGY_JWT) {
  constructor(
    config: ConfigService,
    private readonly requestContext: RequestContextService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('JWT_ACCESS_SECRET', ''),
    });
  }

  validate(payload: JwtPayload): AuthenticatedUser {
    if (payload.type !== TOKEN_TYPE_ACCESS) {
      throw new UnauthorizedException('Invalid token type');
    }

    const user: AuthenticatedUser = {
      userId: payload.sub,
      companyId: payload.companyId,
      role: payload.role,
      sessionId: payload.sessionId,
    };

    this.requestContext.set({
      companyId: user.companyId,
      userId: user.userId,
      role: user.role,
      sessionId: user.sessionId,
    });

    return user;
  }
}
