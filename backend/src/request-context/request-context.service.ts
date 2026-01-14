import { Injectable } from '@nestjs/common';
import { AsyncLocalStorage } from 'node:async_hooks';
import { Role } from '../auth/roles';

export type RequestContext = {
  companyId?: string;
  userId?: string;
  role?: Role;
  sessionId?: string;
  allowEngineWrites?: boolean;
};

@Injectable()
export class RequestContextService {
  private readonly als = new AsyncLocalStorage<RequestContext>();

  run<T>(ctx: RequestContext, fn: () => T): T {
    return this.als.run(ctx, fn);
  }

  get(): RequestContext | undefined {
    return this.als.getStore();
  }

  set(partial: RequestContext): void {
    const current = this.als.getStore();
    if (!current) {
      throw new Error('Request context not initialized');
    }
    Object.assign(current, partial);
  }
}
