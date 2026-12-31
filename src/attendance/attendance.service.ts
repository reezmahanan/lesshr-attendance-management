import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import type { Model } from 'mongoose';
import type { AuthenticatedUser } from '../auth/auth.types';
import { User, UserRole } from '../users/user.schema';
import { toUserResponse } from '../users/user-response';
import { AttendanceHistoryQueryDto } from './dto/attendance-history-query.dto';
import { AttendanceReportQueryDto } from './dto/attendance-report-query.dto';
import {
  AttendanceSession,
  AttendanceSessionDocument,
} from './attendance.schema';

const millisecondsPerDay = 24 * 60 * 60 * 1000;
const millisecondsPerHour = 60 * 60 * 1000;

@Injectable()
export class AttendanceService implements OnModuleInit {
  constructor(
    @InjectModel(AttendanceSession.name)
    private readonly sessions: Model<AttendanceSession>,
    @InjectModel(User.name)
    private readonly users: Model<User>,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.sessions.createIndexes();
  }

  async checkIn(user: AuthenticatedUser) {
    const userId = new Types.ObjectId(user.id);
    const activeSession = await this.sessions.exists({
      userId,
      checkOutAt: null,
    });

    if (activeSession) {
      throw new ConflictException('You are already checked in');
    }

    try {
      const session = await this.sessions.create({
        userId,
        checkInAt: new Date(),
        checkOutAt: null,
      });
      return this.toResponse(session);
    } catch (error) {
      if (this.isDuplicateKeyError(error)) {
        throw new ConflictException('You are already checked in');
      }
      throw error;
    }
  }

  async checkOut(user: AuthenticatedUser) {
    const session = await this.sessions
      .findOneAndUpdate(
        {
          userId: new Types.ObjectId(user.id),
          checkOutAt: null,
        },
        { $set: { checkOutAt: new Date() } },
        { new: true, runValidators: true },
      )
      .exec();

    if (!session) {
      throw new ConflictException('You do not have an active check-in');
    }

    return this.toResponse(session);
  }

  async today(user: AuthenticatedUser) {
    const userId = new Types.ObjectId(user.id);
    const now = new Date();
    const dayStart = this.utcDayStart(now);
    const nextDay = new Date(dayStart.getTime() + millisecondsPerDay);
    const [sessions, activeSession] = await Promise.all([
      this.sessions
        .find({
          userId,
          checkInAt: { $gte: dayStart, $lt: nextDay },
        })
        .sort({ checkInAt: 1 })
        .exec(),
      this.sessions
        .findOne({ userId, checkOutAt: null })
        .exec(),
    ]);

    return {
      date: dayStart.toISOString().slice(0, 10),
      isCheckedIn: activeSession !== null,
      activeSession: activeSession ? this.toResponse(activeSession) : null,
      sessions: sessions.map((session) => this.toResponse(session)),
    };
  }

  async history(user: AuthenticatedUser, query: AttendanceHistoryQueryDto) {
    const userId = new Types.ObjectId(user.id);
    const from = query.from ? this.parseUtcDate(query.from) : undefined;
    const to = query.to ? this.parseUtcDate(query.to) : undefined;

    if (from && to && from > to) {
      throw new BadRequestException('"from" must be on or before "to"');
    }

    const filter: {
      userId: Types.ObjectId;
      checkInAt?: { $gte?: Date; $lt?: Date };
    } = { userId };

    if (from || to) {
      filter.checkInAt = {};
      if (from) filter.checkInAt.$gte = from;
      if (to) {
        filter.checkInAt.$lt = new Date(to.getTime() + millisecondsPerDay);
      }
    }

    const sessions = await this.sessions
      .find(filter)
      .sort({ checkInAt: -1 })
      .exec();

    return sessions.map((session) => this.toResponse(session));
  }

  async monthlyReport(query: AttendanceReportQueryDto) {
    if (!Types.ObjectId.isValid(query.employeeId)) {
      throw new BadRequestException('employeeId must be a valid employee ID');
    }
    const monthStart = this.parseUtcMonth(query.month);
    const monthEnd = new Date(monthStart);
    monthEnd.setUTCMonth(monthEnd.getUTCMonth() + 1);
    const employeeId = new Types.ObjectId(query.employeeId);
    const [employee, sessions] = await Promise.all([
      this.users
        .findOne({ _id: employeeId, role: UserRole.Employee })
        .exec(),
      this.sessions
        .find({
          userId: employeeId,
          checkInAt: { $lt: monthEnd },
          $or: [{ checkOutAt: { $gt: monthStart } }, { checkOutAt: null }],
        })
        .sort({ checkInAt: 1 })
        .exec(),
    ]);

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    const daysInMonth = new Date(
      monthEnd.getTime() - millisecondsPerDay,
    ).getUTCDate();
    const dailyBreakdown = Array.from({ length: daysInMonth }, (_, index) => ({
      date: `${query.month}-${String(index + 1).padStart(2, '0')}`,
      sessions: [] as Array<ReturnType<typeof this.toResponse> & {
        hoursWorked: number;
      }>,
      totalMilliseconds: 0,
    }));
    const reportAsOf = new Date(Math.min(Date.now(), monthEnd.getTime()));

    for (const session of sessions) {
      const sessionStart = Math.max(
        session.checkInAt.getTime(),
        monthStart.getTime(),
      );
      const sessionEnd = Math.min(
        (session.checkOutAt ?? reportAsOf).getTime(),
        monthEnd.getTime(),
      );
      let dayStart = this.utcDayStart(new Date(sessionStart));

      while (dayStart.getTime() < sessionEnd) {
        const dayIndex = Math.floor(
          (dayStart.getTime() - monthStart.getTime()) / millisecondsPerDay,
        );
        const daily = dailyBreakdown[dayIndex];
        const workedMilliseconds =
          Math.min(sessionEnd, dayStart.getTime() + millisecondsPerDay) -
          Math.max(sessionStart, dayStart.getTime());

        if (workedMilliseconds > 0) {
          daily.sessions.push({
            ...this.toResponse(session),
            hoursWorked: this.roundHours(workedMilliseconds),
          });
          daily.totalMilliseconds += workedMilliseconds;
        }

        dayStart = new Date(dayStart.getTime() + millisecondsPerDay);
      }
    }

    const totalMilliseconds = dailyBreakdown.reduce(
      (total, day) => total + day.totalMilliseconds,
      0,
    );

    return {
      employee: toUserResponse(employee),
      month: query.month,
      dailyBreakdown: dailyBreakdown.map((day) => ({
        date: day.date,
        sessions: day.sessions,
        totalHours: this.roundHours(day.totalMilliseconds),
      })),
      totalHoursWorked: this.roundHours(totalMilliseconds),
    };
  }

  private toResponse(session: AttendanceSessionDocument) {
    return {
      id: session.id,
      checkInAt: session.checkInAt,
      checkOutAt: session.checkOutAt,
    };
  }

  private utcDayStart(date: Date): Date {
    return new Date(
      Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
    );
  }

  private parseUtcDate(value: string): Date {
    const date = new Date(`${value}T00:00:00.000Z`);
    if (
      Number.isNaN(date.getTime()) ||
      date.toISOString().slice(0, 10) !== value
    ) {
      throw new BadRequestException('Dates must be valid YYYY-MM-DD values');
    }
    return date;
  }

  private parseUtcMonth(value: string): Date {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) {
      throw new BadRequestException('month must use the YYYY-MM format');
    }
    const [year, month] = value.split('-').map(Number);
    const date = new Date(0);
    date.setUTCHours(0, 0, 0, 0);
    date.setUTCFullYear(year, month - 1, 1);
    return date;
  }

  private roundHours(milliseconds: number): number {
    return Math.round((milliseconds / millisecondsPerHour) * 100) / 100;
  }

  private isDuplicateKeyError(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 11000
    );
  }
}
