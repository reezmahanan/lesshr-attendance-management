import { Controller, Get, Post, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import type { AuthenticatedUser } from '../auth/auth.types';
import { RolePolicy } from '../auth/role.policy';
import { AttendanceHistoryQueryDto } from './dto/attendance-history-query.dto';
import { AttendanceReportQueryDto } from './dto/attendance-report-query.dto';
import { AttendanceService } from './attendance.service';

@Controller('attendance')
export class AttendanceController {
  constructor(private readonly attendance: AttendanceService) {}

  @Post('check-in')
  @Can(RolePolicy, 'employee')
  checkIn(@CurrentUser() user: AuthenticatedUser) {
    return this.attendance.checkIn(user);
  }

  @Post('check-out')
  @Can(RolePolicy, 'employee')
  checkOut(@CurrentUser() user: AuthenticatedUser) {
    return this.attendance.checkOut(user);
  }

  @Get('today')
  @Can(RolePolicy, 'employee')
  today(@CurrentUser() user: AuthenticatedUser) {
    return this.attendance.today(user);
  }

  @Get('history')
  @Can(RolePolicy, 'employee')
  history(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: AttendanceHistoryQueryDto,
  ) {
    return this.attendance.history(user, query);
  }

  @Get('reports')
  @Can(RolePolicy, 'admin')
  monthlyReport(@Query() query: AttendanceReportQueryDto) {
    return this.attendance.monthlyReport(query);
  }
}
