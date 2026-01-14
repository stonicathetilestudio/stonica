import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';

@Injectable()
export class S3StorageService {
  constructor(private readonly config: ConfigService) {}

  async putPdf(params: {
    key: string;
    body: Buffer;
    contentType: string;
  }): Promise<{ bucket: string; key: string; etag?: string }> {
    const bucket = this.config.get<string>('S3_BUCKET');
    if (!bucket) {
      throw new InternalServerErrorException('S3_BUCKET is not configured');
    }

    const region = this.config.get<string>('AWS_REGION') ?? 'us-east-1';
    const endpoint = this.config.get<string>('S3_ENDPOINT');

    const client = new S3Client({
      region,
      endpoint: endpoint || undefined,
      forcePathStyle: !!endpoint,
      credentials: this.getCredentialsOrUndefined(),
    });

    try {
      const result = await client.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: params.key,
          Body: params.body,
          ContentType: params.contentType,
          IfNoneMatch: '*',
        }),
      );

      return {
        bucket,
        key: params.key,
        etag: result.ETag,
      };
    } catch (e: unknown) {
      const maybe = e as { name?: unknown; $metadata?: unknown };
      const name = typeof maybe.name === 'string' ? maybe.name : '';
      const meta = maybe.$metadata as { httpStatusCode?: unknown } | undefined;
      const httpStatus =
        meta && typeof meta.httpStatusCode === 'number'
          ? meta.httpStatusCode
          : undefined;

      if (name === 'PreconditionFailed' || httpStatus === 412) {
        throw new ConflictException(
          'PDF key already exists (overwrite blocked)',
        );
      }

      throw new InternalServerErrorException('Unable to upload PDF to S3');
    }
  }

  private getCredentialsOrUndefined():
    | { accessKeyId: string; secretAccessKey: string }
    | undefined {
    const accessKeyId = this.config.get<string>('AWS_ACCESS_KEY_ID');
    const secretAccessKey = this.config.get<string>('AWS_SECRET_ACCESS_KEY');

    if (!accessKeyId || !secretAccessKey) return undefined;
    return { accessKeyId, secretAccessKey };
  }
}
