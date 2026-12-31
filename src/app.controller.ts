import { Controller, Get } from '@nestjs/common';
import { Public } from '@nestjs/authentication';

@Controller()
@Public()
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