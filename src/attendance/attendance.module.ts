import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { RolePolicy } from '../auth/role.policy';
import { User, UserSchema } from '../users/user.schema';
import { AttendanceController } from './attendance.controller';
import {
  AttendanceSession,
  AttendanceSessionSchema,
} from './attendance.schema';
import { AttendanceService } from './attendance.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: AttendanceSession.name, schema: AttendanceSessionSchema },
      { name: User.name, schema: UserSchema },
    ]),
  ],
  controllers: [AttendanceController],
  providers: [AttendanceService, RolePolicy],
})
export class AttendanceModule {}
