import { Test, TestingModule } from '@nestjs/testing';
import { HealthController } from './health/health.controller';

describe('AppController', () => {
  let controller: HealthController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
    }).compile();

    controller = app.get<HealthController>(HealthController);
  });

  describe('root', () => {
    it('should return ok=true', () => {
      expect(controller.getHealth()).toEqual({ ok: true });
    });
  });
});
