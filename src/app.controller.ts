import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {

  @Get()
  getHome() {
    return {
      application: 'LessHR',
      message: 'Mini HR & Attendance Management System',
      status: 'running',
    };
  }

  @Get('health')
  healthCheck() {
    return {
      status: 'UP',
      service: 'lesshr-backend',
    };
  }
}