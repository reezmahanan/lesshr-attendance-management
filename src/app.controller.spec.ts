import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  it('returns the service status', () => {
    expect(appController.getHome()).toEqual({
      application: 'LessHR',
      message: 'Mini HR & Attendance Management System',
      status: 'running',
    });
  });

  it('returns the health status', () => {
    expect(appController.healthCheck()).toEqual({
      status: 'UP',
      service: 'lesshr-backend',
    });
  });
});
