import { Injectable } from '@nestjs/common';
import type { HumanReadableEstimate } from '../../estimates/engine/types';

type PdfKitDocument = {
  on(event: 'data', listener: (chunk: Buffer) => void): void;
  on(event: 'end', listener: () => void): void;
  on(event: 'error', listener: (err: unknown) => void): void;
  image(
    src: Buffer,
    x: number,
    y: number,
    options: { fit: [number, number] },
  ): void;
  fontSize(size: number): PdfKitDocument;
  fillColor(color: string): PdfKitDocument;
  text(text: string, options?: { align?: string; underline?: boolean }): void;
  text(
    text: string,
    x: number,
    y: number,
    options?: { align?: string; underline?: boolean },
  ): void;
  text(text: string, options?: { indent?: number }): void;
  moveDown(lines?: number): void;
  end(): void;
};

type CompanyBranding = {
  name: string;
  logo?: string | null;
  gst?: string | null;
  address?: string | null;
};

@Injectable()
export class PdfRendererService {
  async renderQuotationPdf(params: {
    branding: CompanyBranding;
    quotationId: string;
    projectId: string;
    versionCreatedAtIso: string;
    snapshotJson: unknown;
  }): Promise<{ pdfBytes: Buffer; contentType: string }> {
    // This uses a dynamic import so the repo can compile before you install pdfkit.
    const { default: PdfDocImport } = await import('pdfkit');
    const PdfDoc = PdfDocImport as unknown as new (params: {
      size: 'A4';
      margin: number;
    }) => PdfKitDocument;

    const doc = new PdfDoc({ size: 'A4', margin: 40 });

    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));

    const done = new Promise<Buffer>((resolve, reject) => {
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);
    });

    const logoBuf = decodeDataUrlImage(params.branding.logo);
    if (logoBuf) {
      try {
        doc.image(logoBuf, 40, 35, { fit: [80, 80] });
      } catch {
        // ignore invalid logo bytes
      }
      doc.fontSize(20).text(params.branding.name, 130, 45, { align: 'left' });
    } else {
      doc.fontSize(20).text(params.branding.name, { align: 'left' });
    }
    doc.moveDown(0.25);

    if (params.branding.address) {
      doc.fontSize(10).fillColor('#444').text(params.branding.address);
    }
    if (params.branding.gst) {
      doc.fontSize(10).fillColor('#444').text(`GST: ${params.branding.gst}`);
    }

    doc.moveDown();
    doc.fillColor('#000');

    doc.fontSize(14).text('Quotation', { underline: true });
    doc.moveDown(0.5);

    doc.fontSize(10).text(`Quotation ID: ${params.quotationId}`);
    const meta = extractMeta(params.snapshotJson);
    if (meta?.estimateRunId) {
      doc.fontSize(10).text(`Estimate ID: ${meta.estimateRunId}`);
    }
    doc.fontSize(10).text(`Project ID: ${params.projectId}`);
    doc.fontSize(10).text(`Version ID: ${params.versionCreatedAtIso}`);
    doc.fontSize(10).text(`Version Timestamp: ${params.versionCreatedAtIso}`);

    const priceLock = meta?.priceLockTimestampIso ?? null;
    doc
      .fontSize(10)
      .text(`Prices locked as of: ${priceLock ?? 'N/A (snapshot-based)'}`);

    if (meta?.tax) {
      const percent =
        typeof meta.tax.percent === 'number' ? `${meta.tax.percent}%` : 'N/A';
      doc
        .fontSize(10)
        .text(
          `Tax: ${percent} | Mode: ${meta.tax.mode ?? 'N/A'} | Scope: ${meta.tax.scope ?? 'N/A'}`,
        );
    }

    doc.moveDown();

    const human = extractHumanReadable(params.snapshotJson);
    if (!human) {
      doc
        .fontSize(12)
        .fillColor('red')
        .text('Missing humanReadable estimate in snapshotJson.');
      doc.end();
      return { pdfBytes: await done, contentType: 'application/pdf' };
    }

    if (meta?.hasPackagingUnknown) {
      doc.moveDown(0.5);
      doc
        .fontSize(10)
        .fillColor('#b45309')
        .text(
          'Packaging Note: Some items are missing box/packaging metadata. Procurement quantities may need dealer confirmation.',
        );
      doc.fillColor('#000');
      doc.moveDown(0.25);
    }

    for (const room of human.rooms ?? []) {
      doc
        .fillColor('#000')
        .fontSize(12)
        .text(`Room: ${room.name ?? room.roomId}`);

      for (const surface of room.surfaces ?? []) {
        doc
          .fontSize(10)
          .fillColor('#222')
          .text(`Surface: ${surface.type} | Area: ${surface.area}`, {
            indent: 12,
          });

        for (const tile of surface.tiles ?? []) {
          const procurementLabel =
            typeof tile.requiredBoxes === 'number'
              ? ` | Boxes: ${tile.requiredBoxes}`
              : '';
          doc
            .fontSize(9)
            .fillColor('#444')
            .text(
              `${tile.tileName} (${tile.tileType}) ${tile.sizeLabel} | Units: ${tile.requiredUnits} | Unit Price: ${tile.unitPrice} | Cost: ${tile.materialCost}`,
              { indent: 24 },
            );
          if (procurementLabel) {
            doc
              .fontSize(9)
              .fillColor('#444')
              .text(`Procurement${procurementLabel}`, { indent: 36 });
          }
        }
      }

      doc.moveDown(0.5);
    }

    doc.moveDown();
    doc
      .fillColor('#000')
      .fontSize(12)
      .text('Cost Summary', { underline: true });
    doc.moveDown(0.25);

    const totals = human.totals;
    doc.fontSize(10).text(`Tile: ${totals.tileCost}`);
    doc.fontSize(10).text(`Labour: ${totals.labour}`);
    doc.fontSize(10).text(`Transport: ${totals.transport}`);
    doc.fontSize(10).text(`Tax: ${totals.tax}`);
    doc.fontSize(11).text(`Total: ${totals.total}`, { underline: true });

    doc.moveDown();
    doc
      .fillColor('#000')
      .fontSize(12)
      .text('Risks & Assumptions', { underline: true });
    doc.moveDown(0.25);

    const risks = human.risks;
    doc.fontSize(10).text('Risk Flags:');
    for (const r of risks.riskFlags ?? []) {
      doc.fontSize(9).fillColor('#444').text(`- ${r}`, { indent: 12 });
    }

    doc.fillColor('#000');
    doc.moveDown(0.25);
    doc.fontSize(10).text('Installation Assumptions:');
    for (const a of risks.installationAssumptions ?? []) {
      doc.fontSize(9).fillColor('#444').text(`- ${a}`, { indent: 12 });
    }

    doc.fillColor('#000');
    doc.moveDown(0.25);
    doc.fontSize(10).text('Material Assumptions:');
    for (const a of risks.materialAssumptions ?? []) {
      doc.fontSize(9).fillColor('#444').text(`- ${a}`, { indent: 12 });
    }

    doc.fillColor('#000');
    doc.moveDown(0.25);
    doc.fontSize(10).text('Legal Disclaimers:');
    for (const a of risks.legalDisclaimers ?? []) {
      doc.fontSize(9).fillColor('#444').text(`- ${a}`, { indent: 12 });
    }

    doc.end();

    return { pdfBytes: await done, contentType: 'application/pdf' };
  }
}

function decodeDataUrlImage(value?: string | null): Buffer | null {
  if (!value) return null;
  if (!value.startsWith('data:')) return null;
  const commaIndex = value.indexOf(',');
  if (commaIndex < 0) return null;
  const meta = value.slice(5, commaIndex);
  if (!meta.includes('base64')) return null;
  const b64 = value.slice(commaIndex + 1);
  try {
    return Buffer.from(b64, 'base64');
  } catch {
    return null;
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function extractHumanReadable(
  snapshotJson: unknown,
): HumanReadableEstimate | null {
  if (!isPlainObject(snapshotJson)) return null;
  const output = snapshotJson.output;
  if (!isPlainObject(output)) return null;
  const human = output.humanReadable;
  if (!isPlainObject(human)) return null;
  return human as unknown as HumanReadableEstimate;
}

type QuotationMeta = {
  estimateRunId?: string;
  priceLockTimestampIso?: string | null;
  tax?: {
    percent?: number | null;
    mode?: string | null;
    scope?: string | null;
  };
  hasPackagingUnknown?: boolean;
};

function extractMeta(snapshotJson: unknown): QuotationMeta | null {
  if (!isPlainObject(snapshotJson)) return null;

  const engine = snapshotJson.engine;
  const output = snapshotJson.output;
  const inventory = snapshotJson.lockedInventory;

  const estimateRunId = (() => {
    if (isPlainObject(engine) && typeof engine.estimateRunId === 'string') {
      return engine.estimateRunId;
    }
    return undefined;
  })();

  const priceLockTimestampIso = (() => {
    if (!isPlainObject(output)) return null;
    return typeof output.priceLockTimestampIso === 'string'
      ? output.priceLockTimestampIso
      : null;
  })();

  const tax = (() => {
    if (!isPlainObject(output)) return null;
    const t = output.tax;
    if (!isPlainObject(t)) return null;
    return {
      percent: typeof t.percent === 'number' ? t.percent : null,
      mode: typeof t.mode === 'string' ? t.mode : null,
      scope: typeof t.scope === 'string' ? t.scope : null,
    };
  })();

  const hasPackagingUnknown = (() => {
    // Prefer risk flags if present.
    if (isPlainObject(output)) {
      const risk = output.risk;
      if (isPlainObject(risk) && Array.isArray(risk.riskFlags)) {
        if (risk.riskFlags.some((r) => r === 'PACKAGING_UNKNOWN')) return true;
      }
    }
    // Fallback: scan inventory snapshot for missing packaging.
    if (!isPlainObject(inventory)) return false;
    const snap = inventory.snapshot;
    if (!Array.isArray(snap)) return false;
    for (const row of snap) {
      if (!isPlainObject(row)) continue;
      const unitsPerBox =
        typeof row.unitsPerBox === 'number' ? row.unitsPerBox : null;
      const coveragePerBox =
        typeof row.coveragePerBox === 'number' ? row.coveragePerBox : null;
      if (
        (!unitsPerBox || unitsPerBox <= 0) &&
        (!coveragePerBox || coveragePerBox <= 0)
      ) {
        return true;
      }
    }
    return false;
  })();

  return {
    estimateRunId,
    priceLockTimestampIso,
    tax: tax ?? undefined,
    hasPackagingUnknown,
  };
}
