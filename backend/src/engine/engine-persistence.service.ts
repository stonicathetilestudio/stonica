import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { RequestContextService } from '../request-context/request-context.service';
import type { PatternType } from '../estimates/engine/types';

const ESTIMATE_RUN_STATUS_SUCCESS = 'SUCCESS' as const;
const ESTIMATE_RUN_STATUS_FAILED = 'FAILED' as const;

@Injectable()
export class EnginePersistenceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly requestContext: RequestContextService,
  ) {}

  async persistEstimateSuccess(params: {
    estimateRunId: string;
    projectId: string;
    versionCreatedAt: Date;
    pattern: PatternType;
    confidenceScore: number;
    inputJson: Record<string, unknown>;
    outputJson: Record<string, unknown>;
    auditJson: Record<string, unknown>;
    versionSnapshotJson: Record<string, unknown>;
    requestedByUserId?: string;
  }): Promise<{ versionCreatedAt: Date }> {
    const ctx = this.requestContext.get();
    if (!ctx?.companyId) {
      throw new Error('Missing company context');
    }

    const companyId = ctx.companyId;

    return this.runWithEngineWrites(() =>
      this.prisma.$transaction(async (tx) => {
        const version = await tx.version.create({
          data: {
            companyId,
            projectId: params.projectId,
            createdAt: params.versionCreatedAt,
            snapshotJson: params.versionSnapshotJson as Prisma.InputJsonValue,
          },
          select: { createdAt: true },
        });

        await tx.estimateRun.create({
          data: {
            companyId,
            id: params.estimateRunId,
            projectId: params.projectId,
            versionCreatedAt: version.createdAt,
            pattern: params.pattern,
            status: ESTIMATE_RUN_STATUS_SUCCESS,
            confidenceScore: params.confidenceScore,
            inputJson: params.inputJson as Prisma.InputJsonValue,
            outputJson: params.outputJson as Prisma.InputJsonValue,
            auditJson: params.auditJson as Prisma.InputJsonValue,
            requestedByUserId: params.requestedByUserId ?? null,
          },
        });

        await tx.auditLog.create({
          data: {
            companyId,
            action: 'ESTIMATE_RUN_SUCCESS',
            entityType: 'EstimateRun',
            entityId: params.estimateRunId,
            actorUserId: params.requestedByUserId ?? null,
            dataJson: {
              projectId: params.projectId,
              versionCreatedAt: version.createdAt.toISOString(),
              companyId,
            } as Prisma.InputJsonValue,
          },
        });

        return { versionCreatedAt: version.createdAt };
      }),
    );
  }

  async persistEstimateFailure(params: {
    estimateRunId: string;
    projectId: string;
    pattern: PatternType;
    inputJson: Record<string, unknown>;
    auditJson: Record<string, unknown>;
    requestedByUserId?: string;
  }): Promise<void> {
    const ctx = this.requestContext.get();
    if (!ctx?.companyId) {
      throw new Error('Missing company context');
    }

    const companyId = ctx.companyId;

    return this.runWithEngineWrites(() =>
      this.prisma.$transaction(async (tx) => {
        await tx.estimateRun.create({
          data: {
            companyId,
            id: params.estimateRunId,
            projectId: params.projectId,
            pattern: params.pattern,
            status: ESTIMATE_RUN_STATUS_FAILED,
            confidenceScore: 0,
            inputJson: params.inputJson as Prisma.InputJsonValue,
            outputJson: {},
            auditJson: params.auditJson as Prisma.InputJsonValue,
            requestedByUserId: params.requestedByUserId ?? null,
          },
        });

        await tx.auditLog.create({
          data: {
            companyId,
            action: 'ESTIMATE_RUN_FAILED',
            entityType: 'EstimateRun',
            entityId: params.estimateRunId,
            actorUserId: params.requestedByUserId ?? null,
            dataJson: {
              projectId: params.projectId,
              reason: 'Unable to run estimate',
            } as Prisma.InputJsonValue,
          },
        });
      }),
    );
  }

  async persistVersionPdf(params: {
    quotationId: string;
    projectId: string;
    versionCreatedAt: Date;
    s3Bucket: string;
    s3Key: string;
    s3Etag?: string | null;
    contentType: string;
    sizeBytes: number;
    actorUserId?: string;
  }): Promise<{
    id: string;
    createdAt: Date;
    s3Bucket: string;
    s3Key: string;
  }> {
    const ctx = this.requestContext.get();
    if (!ctx?.companyId) {
      throw new Error('Missing company context');
    }

    const companyId = ctx.companyId;

    return this.runWithEngineWrites(() =>
      this.prisma.$transaction(async (tx) => {
        const row = await tx.versionPdf.create({
          data: {
            companyId,
            id: params.quotationId,
            projectId: params.projectId,
            versionCreatedAt: params.versionCreatedAt,
            s3Bucket: params.s3Bucket,
            s3Key: params.s3Key,
            s3Etag: params.s3Etag ?? null,
            sizeBytes: params.sizeBytes,
            contentType: params.contentType,
          },
          select: { id: true, createdAt: true, s3Bucket: true, s3Key: true },
        });

        await tx.auditLog.create({
          data: {
            companyId,
            action: 'VERSION_PDF_CREATED',
            entityType: 'VersionPdf',
            entityId: row.id,
            actorUserId: params.actorUserId ?? null,
            dataJson: {
              projectId: params.projectId,
              versionCreatedAt: params.versionCreatedAt.toISOString(),
              s3Bucket: params.s3Bucket,
              s3Key: params.s3Key,
            } as Prisma.InputJsonValue,
          },
        });

        return row;
      }),
    );
  }

  private async runWithEngineWrites<T>(fn: () => Promise<T>): Promise<T> {
    const ctx = this.requestContext.get();
    if (!ctx) {
      throw new Error('Request context not initialized');
    }

    const prev = ctx.allowEngineWrites;
    this.requestContext.set({ allowEngineWrites: true });
    try {
      return await fn();
    } finally {
      this.requestContext.set({ allowEngineWrites: prev });
    }
  }
}
