import { ConflictException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { Types } from 'mongoose';
import { User, UserRole } from '../users/user.schema';
import type { AuthenticatedUser } from '../auth/auth.types';
import { AttendanceSession } from './attendance.schema';
import { AttendanceService } from './attendance.service';

describe('AttendanceService', () => {
  let service: AttendanceService;
  const sessions = {
    create: jest.fn(),
    createIndexes: jest.fn(),
    exists: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    findOneAndUpdate: jest.fn(),
  };
  const users = {
    findOne: jest.fn(),
  };
  const employeeId = '507f1f77bcf86cd799439011';
  const employee: AuthenticatedUser = {
    id: employeeId,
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
  const now = new Date('2026-12-31T12:30:00.000Z');

  beforeEach(async () => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    jest.setSystemTime(now);

    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        AttendanceService,
        { provide: getModelToken(AttendanceSession.name), useValue: sessions },
        { provide: getModelToken(User.name), useValue: users },
      ],
    }).compile();

    service = moduleRef.get(AttendanceService);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('creates a check-in with a server timestamp and rejects an existing active session', async () => {
    const session = makeSession('session-1', now, null);
    sessions.exists.mockResolvedValue(null);
    sessions.create.mockResolvedValue(session);

    const result = await service.checkIn(employee);

    expect(sessions.create).toHaveBeenCalledWith({
      userId: new Types.ObjectId(employeeId),
      checkInAt: now,
      checkOutAt: null,
    });
    expect(result).toEqual({
      id: 'session-1',
      checkInAt: now,
      checkOutAt: null,
    });
  });

  it('rejects check-in when an active session already exists', async () => {
    sessions.exists.mockResolvedValue({ _id: new Types.ObjectId() });

    await expect(service.checkIn(employee)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(sessions.create).not.toHaveBeenCalled();
  });

  it('returns a conflict if concurrent check-ins hit the unique open-session index', async () => {
    sessions.exists.mockResolvedValue(null);
    sessions.create.mockRejectedValue({ code: 11000 });

    await expect(service.checkIn(employee)).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('checks out the active session using a server timestamp', async () => {
    const checkInAt = new Date('2026-12-31T08:00:00.000Z');
    const session = makeSession('session-2', checkInAt, now);
    const query = makeQuery(session);
    sessions.findOneAndUpdate.mockReturnValue(query);

    const result = await service.checkOut(employee);

    expect(sessions.findOneAndUpdate).toHaveBeenCalledWith(
      {
        userId: new Types.ObjectId(employeeId),
        checkOutAt: null,
      },
      { $set: { checkOutAt: now } },
      { new: true, runValidators: true },
    );
    expect(result.checkOutAt).toEqual(now);
  });

  it('rejects check-out when there is no active session', async () => {
    sessions.findOneAndUpdate.mockReturnValue(makeQuery(null));

    await expect(service.checkOut(employee)).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('returns today activity and the active session for the authenticated employee', async () => {
    const todaySession = makeSession(
      'session-today',
      new Date('2026-12-31T08:00:00.000Z'),
      null,
    );
    const activeQuery = makeQuery(todaySession);
    const listQuery = makeQuery([todaySession]);
    sessions.find.mockReturnValue(listQuery);
    sessions.findOne.mockReturnValue(activeQuery);

    const result = await service.today(employee);

    expect(sessions.find).toHaveBeenCalledWith({
      userId: new Types.ObjectId(employeeId),
      checkInAt: {
        $gte: new Date('2026-12-31T00:00:00.000Z'),
        $lt: new Date('2027-01-01T00:00:00.000Z'),
      },
    });
    expect(result.isCheckedIn).toBe(true);
    expect(result.activeSession?.id).toBe('session-today');
    expect(result.sessions).toHaveLength(1);
  });

  it('filters history to the signed-in employee and includes the end date', async () => {
    const query = makeQuery([]);
    sessions.find.mockReturnValue(query);

    await service.history(employee, {
      from: '2026-12-01',
      to: '2026-12-31',
    });

    expect(sessions.find).toHaveBeenCalledWith({
      userId: new Types.ObjectId(employeeId),
      checkInAt: {
        $gte: new Date('2026-12-01T00:00:00.000Z'),
        $lt: new Date('2027-01-01T00:00:00.000Z'),
      },
    });
  });

  it('rejects invalid date filters instead of issuing an unbounded query', async () => {
    await expect(
      service.history(employee, { from: '2026-02-31' }),
    ).rejects.toThrow('Dates must be valid YYYY-MM-DD values');
    expect(sessions.find).not.toHaveBeenCalled();
  });

  it('builds attendance indexes before the module finishes initializing', async () => {
    sessions.createIndexes.mockResolvedValue([]);

    await service.onModuleInit();

    expect(sessions.createIndexes).toHaveBeenCalledTimes(1);
  });

  it('groups monthly sessions by UTC day and calculates daily and monthly hours', async () => {
    const userQuery = makeQuery({
      ...employee,
      _id: new Types.ObjectId(employeeId),
      id: employeeId,
    });
    const sessionsQuery = makeQuery([
      makeSession(
        'session-a',
        new Date('2026-12-01T08:00:00.000Z'),
        new Date('2026-12-01T09:30:00.000Z'),
      ),
      makeSession(
        'session-b',
        new Date('2026-12-01T10:00:00.000Z'),
        new Date('2026-12-01T10:45:00.000Z'),
      ),
      makeSession(
        'session-c',
        new Date('2026-12-02T08:00:00.000Z'),
        new Date('2026-12-02T10:30:00.000Z'),
      ),
    ]);
    users.findOne.mockReturnValue(userQuery);
    sessions.find.mockReturnValue(sessionsQuery);

    const result = await service.monthlyReport({
      employeeId,
      month: '2026-12',
    });

    expect(result.dailyBreakdown[0]).toMatchObject({
      date: '2026-12-01',
      totalHours: 2.25,
    });
    expect(result.dailyBreakdown[0].sessions).toHaveLength(2);
    expect(result.dailyBreakdown[1]).toMatchObject({
      date: '2026-12-02',
      totalHours: 2.5,
    });
    expect(result.dailyBreakdown[2]).toMatchObject({
      date: '2026-12-03',
      totalHours: 0,
      sessions: [],
    });
    expect(result.totalHoursWorked).toBe(4.75);
  });

  it('includes all days in a leap-year report month', async () => {
    users.findOne.mockReturnValue(makeQuery({
      ...employee,
      _id: new Types.ObjectId(employeeId),
      id: employeeId,
    }));
    sessions.find.mockReturnValue(makeQuery([]));

    const result = await service.monthlyReport({
      employeeId,
      month: '2024-02',
    });

    expect(result.dailyBreakdown).toHaveLength(29);
    expect(result.dailyBreakdown[28].date).toBe('2024-02-29');
  });

  it('splits overnight sessions across UTC days and includes month-boundary overlap', async () => {
    jest.setSystemTime(new Date('2027-01-03T00:00:00.000Z'));
    users.findOne.mockReturnValue(makeQuery({
      ...employee,
      _id: new Types.ObjectId(employeeId),
      id: employeeId,
    }));
    sessions.find.mockReturnValue(
      makeQuery([
        makeSession(
          'session-from-november',
          new Date('2026-11-30T23:00:00.000Z'),
          new Date('2026-12-01T02:00:00.000Z'),
        ),
        makeSession(
          'session-overnight',
          new Date('2026-12-02T23:00:00.000Z'),
          new Date('2026-12-03T01:00:00.000Z'),
        ),
        makeSession(
          'session-into-january',
          new Date('2026-12-31T23:00:00.000Z'),
          new Date('2027-01-01T02:00:00.000Z'),
        ),
      ]),
    );

    const result = await service.monthlyReport({
      employeeId,
      month: '2026-12',
    });

    expect(result.dailyBreakdown[0]).toMatchObject({
      date: '2026-12-01',
      totalHours: 2,
      sessions: [expect.objectContaining({ hoursWorked: 2 })],
    });
    expect(result.dailyBreakdown[1].totalHours).toBe(1);
    expect(result.dailyBreakdown[2].totalHours).toBe(1);
    expect(result.dailyBreakdown[30].totalHours).toBe(1);
    expect(result.totalHoursWorked).toBe(5);
  });
});

function makeSession(id: string, checkInAt: Date, checkOutAt: Date | null) {
  return {
    id,
    checkInAt,
    checkOutAt,
  };
}

function makeQuery<T>(value: T) {
  return {
    exec: jest.fn().mockResolvedValue(value),
    sort: jest.fn().mockReturnThis(),
  };
}
