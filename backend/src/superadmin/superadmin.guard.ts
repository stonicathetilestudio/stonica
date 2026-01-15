import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { timingSafeEqual } from 'node:crypto';

@Injectable()
export class SuperAdminGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const key = this.config.get<string>('SUPERADMIN_API_KEY');
    if (!key) {
      throw new InternalServerErrorException(
        'SUPERADMIN_API_KEY is not configured',
      );
    }

    const req = context
      .switchToHttp()
      .getRequest<{ headers?: Record<string, unknown> }>();

    const headerRaw = req.headers?.['x-superadmin-key'];
    const provided = typeof headerRaw === 'string' ? headerRaw : '';

    const a = Buffer.from(key);
    const b = Buffer.from(provided);

    if (a.length !== b.length) {
      throw new ForbiddenException('Invalid super admin key');
    }

    if (!timingSafeEqual(a, b)) {
      throw new ForbiddenException('Invalid super admin key');
    }

    return true;
  }
}
