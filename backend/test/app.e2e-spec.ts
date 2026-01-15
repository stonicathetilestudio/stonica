import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  it('/admin/reports/sales (GET) requires auth', () => {
    return request(app.getHttpServer()).get('/admin/reports/sales').expect(401);
  });

  it('/admin/reports/tile-usage (GET) requires auth', () => {
    return request(app.getHttpServer())
      .get('/admin/reports/tile-usage')
      .expect(401);
  });

  it('/admin/reports/stock (GET) requires auth', () => {
    return request(app.getHttpServer()).get('/admin/reports/stock').expect(401);
  });

  it('/admin/reports/conversion (GET) requires auth', () => {
    return request(app.getHttpServer())
      .get('/admin/reports/conversion')
      .expect(401);
  });
});
