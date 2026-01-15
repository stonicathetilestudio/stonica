import {
  ForbiddenException,
  INestApplication,
  Injectable,
  InternalServerErrorException,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { Prisma, PrismaClient } from '@prisma/client';
import { RequestContextService } from '../request-context/request-context.service';

const NON_TENANT_MODELS = new Set<string>(['Company', 'Plan']);

const IMMUTABLE_MODELS = new Set<string>([
  'Version',
  'EstimateRun',
  'VersionPdf',
  'AuditLog',
]);

const ENGINE_WRITE_MODELS = new Set<string>([
  'Version',
  'EstimateRun',
  'VersionPdf',
  'AuditLog',
]);

function isTenantModel(model: string | undefined): model is string {
  return !!model && !NON_TENANT_MODELS.has(model);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function injectCompanyIdDeep(value: unknown, companyId: string): unknown {
  if (Array.isArray(value)) {
    return value.map((v) => injectCompanyIdDeep(v, companyId));
  }

  if (!isPlainObject(value)) return value;

  const obj: Record<string, unknown> = { ...value };

  if (Object.prototype.hasOwnProperty.call(obj, 'companyId')) {
    if (obj.companyId && obj.companyId !== companyId) {
      throw new ForbiddenException('Cross-company write blocked');
    }
    obj.companyId = companyId;
  }

  for (const [key, val] of Object.entries(obj)) {
    if (key === 'create') {
      obj[key] = injectCompanyIdDeep(val, companyId);
      continue;
    }
    if (key === 'createMany' && isPlainObject(val) && Array.isArray(val.data)) {
      obj[key] = { ...val, data: injectCompanyIdDeep(val.data, companyId) };
      continue;
    }

    obj[key] = injectCompanyIdDeep(val, companyId);
  }

  return obj;
}

const TENANT_COMPOUND_WHERE_KEYS: Record<string, string[]> = {
  User: ['companyId_id', 'companyId_email'],
  UserSession: ['companyId_id'],
  UserPermission: ['companyId_userId_permission'],
  Tile: ['companyId_id'],
  TileSize: ['companyId_id'],
  TilePrice: ['companyId_id'],
  Stock: ['companyId_tileSizeId'],
  TileBatch: ['companyId_id', 'companyId_tileSizeId_batchCode'],
  TileBatchStock: ['companyId_tileBatchId'],
  Project: ['companyId_id'],
  Room: ['companyId_id'],
  Surface: ['companyId_id'],
  SurfaceOpening: ['companyId_id'],
  ProjectTile: ['companyId_surfaceId_tileSizeId'],
  ProjectCost: ['companyId_projectId'],
  CompanySubscription: ['companyId_id'],
  UsageCounter: ['companyId_periodStart'],
  Version: ['companyId_projectId_createdAt'],
  EstimateRun: ['companyId_id'],
  InventoryReservation: ['companyId_id'],
  InventoryReservationItem: ['companyId_id'],
  VersionPdf: ['companyId_id', 'companyId_s3Bucket_s3Key'],
  AuditLog: ['companyId_id'],
};

const TENANT_ID_TO_COMPOUND_KEY: Record<
  string,
  { idField: string; compoundKey: string }
> = {
  User: { idField: 'id', compoundKey: 'companyId_id' },
  UserSession: { idField: 'id', compoundKey: 'companyId_id' },
  Tile: { idField: 'id', compoundKey: 'companyId_id' },
  TileSize: { idField: 'id', compoundKey: 'companyId_id' },
  TilePrice: { idField: 'id', compoundKey: 'companyId_id' },
  TileBatch: { idField: 'id', compoundKey: 'companyId_id' },
  Project: { idField: 'id', compoundKey: 'companyId_id' },
  Room: { idField: 'id', compoundKey: 'companyId_id' },
  Surface: { idField: 'id', compoundKey: 'companyId_id' },
  SurfaceOpening: { idField: 'id', compoundKey: 'companyId_id' },
  EstimateRun: { idField: 'id', compoundKey: 'companyId_id' },
  InventoryReservation: { idField: 'id', compoundKey: 'companyId_id' },
  InventoryReservationItem: { idField: 'id', compoundKey: 'companyId_id' },
  CompanySubscription: { idField: 'id', compoundKey: 'companyId_id' },
  VersionPdf: { idField: 'id', compoundKey: 'companyId_id' },
  AuditLog: { idField: 'id', compoundKey: 'companyId_id' },
};

function enforceCompanyIdOnCompoundWhere(params: {
  model: string;
  where: Record<string, unknown>;
  companyId: string;
}): Record<string, unknown> {
  if (params.where.companyId && params.where.companyId !== params.companyId) {
    throw new ForbiddenException('Cross-company query blocked');
  }

  const idRewrite = TENANT_ID_TO_COMPOUND_KEY[params.model];
  if (
    idRewrite &&
    params.where[idRewrite.idField] &&
    !params.where[idRewrite.compoundKey]
  ) {
    return {
      ...params.where,
      [idRewrite.compoundKey]: {
        companyId: params.companyId,
        [idRewrite.idField]: params.where[idRewrite.idField],
      },
    };
  }

  const allowedKeys = TENANT_COMPOUND_WHERE_KEYS[params.model] ?? [];
  for (const key of allowedKeys) {
    const compound = params.where[key] as Record<string, unknown> | undefined;
    if (!compound) continue;

    if (compound.companyId && compound.companyId !== params.companyId) {
      throw new ForbiddenException('Cross-company query blocked');
    }

    return {
      ...params.where,
      [key]: { ...compound, companyId: params.companyId },
    };
  }

  throw new ForbiddenException(
    'Tenant-scoped unique operation must use a compound unique input that includes companyId',
  );
}

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor(private readonly requestContext: RequestContextService) {
    super({
      log:
        process.env.NODE_ENV === 'production'
          ? ['error', 'warn']
          : ['query', 'error', 'warn'],
    });

    type MiddlewareParams = {
      model?: unknown;
      action?: unknown;
      args?: unknown;
      [key: string]: unknown;
    };
    type MiddlewareNext = (params: MiddlewareParams) => Promise<unknown>;
    type Middleware = (
      params: MiddlewareParams,
      next: MiddlewareNext,
    ) => Promise<unknown>;

    const middleware: Middleware = async (params, next) => {
      if (!isPlainObject(params)) {
        return next(params);
      }

      const model = typeof params.model === 'string' ? params.model : undefined;
      if (!isTenantModel(model)) {
        return next(params);
      }

      if (model && IMMUTABLE_MODELS.has(model)) {
        const forbiddenActions = new Set([
          'update',
          'delete',
          'upsert',
          'updateMany',
          'deleteMany',
        ]);

        const actionValue =
          typeof params.action === 'string' ? params.action : '';
        if (forbiddenActions.has(actionValue)) {
          throw new ForbiddenException('Immutable history cannot be modified');
        }
      }

      const ctx = this.requestContext.get();
      if (!ctx?.companyId) {
        throw new InternalServerErrorException(
          'Missing company context for tenant query',
        );
      }

      const action = typeof params.action === 'string' ? params.action : '';
      if (
        model &&
        ENGINE_WRITE_MODELS.has(model) &&
        (action === 'create' ||
          action === 'createMany' ||
          action === 'update' ||
          action === 'updateMany' ||
          action === 'delete' ||
          action === 'deleteMany' ||
          action === 'upsert') &&
        !ctx.allowEngineWrites
      ) {
        throw new ForbiddenException(
          'Direct writes to locked history are blocked',
        );
      }

      const companyId = ctx.companyId;

      const rawArgs = params.args;
      const args: Record<string, unknown> = isPlainObject(rawArgs)
        ? rawArgs
        : {};

      if (
        action === 'findMany' ||
        action === 'findFirst' ||
        action === 'findFirstOrThrow' ||
        action === 'count' ||
        action === 'aggregate' ||
        action === 'groupBy'
      ) {
        const rawWhere = (args.where ?? {}) as unknown;
        const where: Record<string, unknown> = isPlainObject(rawWhere)
          ? rawWhere
          : {};
        if (where.companyId && where.companyId !== companyId) {
          throw new ForbiddenException('Cross-company query blocked');
        }
        args.where = { ...where, companyId };
        params.args = args;
        return next(params);
      }

      if (
        action === 'findUnique' ||
        action === 'findUniqueOrThrow' ||
        action === 'update' ||
        action === 'delete' ||
        action === 'upsert'
      ) {
        const rawWhere = (args.where ?? {}) as unknown;
        const where: Record<string, unknown> = isPlainObject(rawWhere)
          ? rawWhere
          : {};
        args.where = enforceCompanyIdOnCompoundWhere({
          model,
          where,
          companyId,
        });

        if (action === 'upsert') {
          const create = (args.create ?? {}) as Record<string, unknown>;
          if (create.companyId && create.companyId !== companyId) {
            throw new ForbiddenException('Cross-company write blocked');
          }
          args.create = injectCompanyIdDeep(
            { ...create, companyId },
            companyId,
          ) as Record<string, unknown>;

          const update = (args.update ?? {}) as Record<string, unknown>;
          if (update.companyId && update.companyId !== companyId) {
            throw new ForbiddenException('Cross-company write blocked');
          }
          args.update = injectCompanyIdDeep(update, companyId) as Record<
            string,
            unknown
          >;
        }

        params.args = args;
        return next(params);
      }

      if (action === 'create') {
        const rawData = (args.data ?? {}) as unknown;
        const data: Record<string, unknown> = isPlainObject(rawData)
          ? rawData
          : {};
        if (data.companyId && data.companyId !== companyId) {
          throw new ForbiddenException('Cross-company write blocked');
        }
        args.data = injectCompanyIdDeep(
          { ...data, companyId },
          companyId,
        ) as Record<string, unknown>;
        params.args = args;
        return next(params);
      }

      if (
        action === 'createMany' ||
        action === 'updateMany' ||
        action === 'deleteMany'
      ) {
        const rawWhere = (args.where ?? {}) as unknown;
        const where: Record<string, unknown> = isPlainObject(rawWhere)
          ? rawWhere
          : {};
        if (where.companyId && where.companyId !== companyId) {
          throw new ForbiddenException('Cross-company query blocked');
        }
        args.where = { ...where, companyId };

        if (action === 'createMany') {
          const data = args.data as Record<string, unknown>[] | undefined;
          if (Array.isArray(data)) {
            args.data = injectCompanyIdDeep(data, companyId) as Record<
              string,
              unknown
            >[];
          }
        }

        if (action === 'updateMany') {
          const rawData = (args.data ?? {}) as unknown;
          const data: Record<string, unknown> = isPlainObject(rawData)
            ? rawData
            : {};
          if (data.companyId && data.companyId !== companyId) {
            throw new ForbiddenException('Cross-company write blocked');
          }
        }

        params.args = args;
        return next(params);
      }

      return next(params);
    };

    const maybe = this as unknown as { $use?: (mw: Middleware) => void };
    maybe.$use?.(middleware);
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }

  enableShutdownHooks(app: INestApplication) {
    const close = () => {
      void app.close();
    };

    process.once('beforeExit', close);
    process.once('SIGINT', close);
    process.once('SIGTERM', close);
  }

  getUnscopedClient(): PrismaClient {
    return this;
  }

  getCompanyIdOrThrow(): string {
    const ctx = this.requestContext.get();
    if (!ctx?.companyId) {
      throw new Error('Missing company context');
    }
    return ctx.companyId;
  }

  transaction<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    return this.$transaction((tx) => fn(tx));
  }
}
