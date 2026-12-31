import { ValidationPipe } from '@nestjs/common';
import { AuthorizationModule } from '@nestjs/authorization';
import { Test, TestingModule } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import type { App } from 'supertest/types';
import request from 'supertest';
import type { NextFunction, Request, Response } from 'express';
import { AuthenticatedUser } from '../src/auth/auth.types';
import { RolePolicy } from '../src/auth/role.policy';
import { UserRole } from '../src/users/user.schema';
import { AttendanceController } from '../src/attendance/attendance.controller';
import { AttendanceService } from '../src/attendance/attendance.service';

describe('AttendanceController (e2e)', () => {
  let app: INestApplication<App>;
  const attendance = {
    checkIn: jest.fn().mockResolvedValue({
      id: 'session-1',
      checkInAt: '2026-12-31T08:00:00.000Z',
      checkOutAt: null,
    }),
    checkOut: jest.fn().mockResolvedValue({
      id: 'session-1',
      checkInAt: '2026-12-31T08:00:00.000Z',
      checkOutAt: '2026-12-31T16:00:00.000Z',
    }),
    history: jest.fn().mockResolvedValue([]),
    monthlyReport: jest.fn().mockResolvedValue({
      month: '2026-12',
      dailyBreakdown: [],
      totalHoursWorked: 0,
    }),
    today: jest.fn().mockResolvedValue({
      date: '2026-12-31',
      isCheckedIn: false,
      activeSession: null,
      sessions: [],
    }),
  };
  const user: AuthenticatedUser = {
    id: '507f1f77bcf86cd799439011',
    email: 'employee@example.com',
    role: UserRole.Employee,
    employeeId: 'E-001',
    fullName: 'Test Employee',
    phone: null,
    department: null,
    designation: null,
    isActive: true,
    mustChangePassword: false,
  };

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AuthorizationModule.forRoot()],
      controllers: [AttendanceController],
      providers: [
        RolePolicy,
        { provide: AttendanceService, useValue: attendance },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    );
    app.use((req: Request, _res: Response, next: NextFunction) => {
      const requestUser =
        req.header('x-test-role') === UserRole.Admin
          ? { ...user, role: UserRole.Admin }
          : user;
      Object.assign(req, {
        user: requestUser,
        [Symbol.for('nestjs.authentication.state')]: {
          user: requestUser,
          session: null,
        },
      });
      next();
    });
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('serves employee check-in, check-out, today, and history routes', async () => {
    await request(app.getHttpServer())
      .post('/attendance/check-in')
      .expect(201);
    await request(app.getHttpServer())
      .post('/attendance/check-out')
      .expect(201);
    await request(app.getHttpServer())
      .get('/attendance/today')
      .expect(200);
    await request(app.getHttpServer())
      .get('/attendance/history?from=2026-12-01&to=2026-12-31')
      .expect(200);

    expect(attendance.checkIn).toHaveBeenCalledWith(user);
    expect(attendance.checkOut).toHaveBeenCalledWith(user);
    expect(attendance.today).toHaveBeenCalledWith(user);
    expect(attendance.history).toHaveBeenCalledWith(user, {
      from: '2026-12-01',
      to: '2026-12-31',
    });
  });

  it('serves the monthly report route to administrators', async () => {
    await request(app.getHttpServer())
      .get(
        '/attendance/reports?employeeId=507f1f77bcf86cd799439011&month=2026-12',
      )
      .set('x-test-role', UserRole.Admin)
      .expect(200);

    expect(attendance.monthlyReport).toHaveBeenCalledWith({
      employeeId: '507f1f77bcf86cd799439011',
      month: '2026-12',
    });
  });

  it('rejects employee access to reports and admin access to employee routes', async () => {
    await request(app.getHttpServer())
      .get(
        '/attendance/reports?employeeId=507f1f77bcf86cd799439011&month=2026-12',
      )
      .expect(403);
    await request(app.getHttpServer())
      .get('/attendance/today')
      .set('x-test-role', UserRole.Admin)
      .expect(403);
  });

  it('validates monthly report parameters before invoking the service', async () => {
    await request(app.getHttpServer())
      .get('/attendance/reports?employeeId=invalid&month=2026-13')
      .set('x-test-role', UserRole.Admin)
      .expect(400);

    expect(attendance.monthlyReport).not.toHaveBeenCalled();
  });
});
