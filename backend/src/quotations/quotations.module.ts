import { Module } from '@nestjs/common';
import { QuotationsController } from './quotations.controller';
import { QuotationsService } from './quotations.service';
import { PdfRendererService } from './services/pdf-renderer.service';
import { S3StorageService } from './services/s3-storage.service';

@Module({
  controllers: [QuotationsController],
  providers: [QuotationsService, PdfRendererService, S3StorageService],
})
export class QuotationsModule {}
