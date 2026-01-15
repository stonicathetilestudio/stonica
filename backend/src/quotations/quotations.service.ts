import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RequestContextService } from '../request-context/request-context.service';
import { EnginePersistenceService } from '../engine/engine-persistence.service';
import { GenerateQuotationDto } from './dto/generate-quotation.dto';
import { PdfRendererService } from './services/pdf-renderer.service';
import { S3StorageService } from './services/s3-storage.service';
import { randomUUID } from 'node:crypto';
import { BillingService } from '../billing/billing.service';

@Injectable()
export class QuotationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly requestContext: RequestContextService,
    private readonly persistence: EnginePersistenceService,
    private readonly pdf: PdfRendererService,
    private readonly s3: S3StorageService,
    private readonly billing: BillingService,
  ) {}

  async generateForVersion(dto: GenerateQuotationDto) {
    const ctx = this.requestContext.get();
    if (!ctx?.companyId) {
      throw new InternalServerErrorException('Missing company context');
    }

    const companyId = ctx.companyId;
    const actorUserId = ctx.userId;

    const versionCreatedAt = new Date(dto.versionCreatedAt);
    if (Number.isNaN(versionCreatedAt.getTime())) {
      throw new BadRequestException('Invalid versionCreatedAt');
    }

    const version = await this.prisma.version.findUnique({
      where: {
        companyId_projectId_createdAt: {
          companyId,
          projectId: dto.projectId,
          createdAt: versionCreatedAt,
        },
      },
      select: {
        companyId: true,
        projectId: true,
        createdAt: true,
        snapshotJson: true,
        company: {
          select: { name: true, logo: true, gst: true, address: true },
        },
      },
    });

    if (!version) {
      throw new BadRequestException('Version not found');
    }

    const quotationId = randomUUID();
    const versionIso = versionCreatedAt.toISOString();

    const safeVersion = versionIso.replace(/[:.]/g, '-');

    const key = `companies/${companyId}/projects/${dto.projectId}/versions/${safeVersion}/pdf/${quotationId}.pdf`;

    const rendered = await this.pdf.renderQuotationPdf({
      branding: {
        name: version.company.name,
        logo: version.company.logo,
        gst: version.company.gst,
        address: version.company.address,
      },
      quotationId,
      projectId: dto.projectId,
      versionCreatedAtIso: versionIso,
      snapshotJson: version.snapshotJson,
    });

    await this.billing.assertCanGeneratePdf({
      sizeBytes: rendered.pdfBytes.length,
    });

    const uploaded = await this.s3.putPdf({
      key,
      body: rendered.pdfBytes,
      contentType: rendered.contentType,
    });

    const row = await this.persistence.persistVersionPdf({
      quotationId,
      projectId: dto.projectId,
      versionCreatedAt,
      s3Bucket: uploaded.bucket,
      s3Key: uploaded.key,
      s3Etag: uploaded.etag ?? null,
      sizeBytes: rendered.pdfBytes.length,
      contentType: rendered.contentType,
      actorUserId: actorUserId ?? undefined,
    });

    await this.billing.incrementPdfGenerated({
      sizeBytes: rendered.pdfBytes.length,
    });

    return {
      quotationId: row.id,
      versionCreatedAt: versionIso,
      createdAt:
        row.createdAt instanceof Date
          ? row.createdAt.toISOString()
          : String(row.createdAt),
      s3: {
        bucket: row.s3Bucket,
        key: row.s3Key,
      },
    };
  }
}
