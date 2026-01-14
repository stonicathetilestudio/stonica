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
    doc.fontSize(10).text(`Project ID: ${params.projectId}`);
    doc.fontSize(10).text(`Estimate Timestamp: ${params.versionCreatedAtIso}`);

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
          doc
            .fontSize(9)
            .fillColor('#444')
            .text(
              `${tile.tileName} (${tile.tileType}) ${tile.sizeLabel} | Units: ${tile.requiredUnits} | Unit Price: ${tile.unitPrice} | Cost: ${tile.materialCost}`,
              { indent: 24 },
            );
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
