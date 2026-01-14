import 'dotenv/config';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';
import { PrismaService } from './prisma/prisma.service';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.enableShutdownHooks();
  app.get(PrismaService).enableShutdownHooks(app);

  const config = app.get(ConfigService);
  const portValue = config.get<string | number>('PORT') ?? 3000;
  const port = typeof portValue === 'number' ? portValue : Number(portValue);
  await app.listen(port);
}
void bootstrap();
