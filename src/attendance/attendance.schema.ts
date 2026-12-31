import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';
import { User } from '../users/user.schema';

@Schema({ timestamps: true })
export class AttendanceSession {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: User.name, required: true })
  userId: Types.ObjectId;

  @Prop({ type: Date, required: true })
  checkInAt: Date;

  @Prop({ type: Date, default: null })
  checkOutAt: Date | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export type AttendanceSessionDocument = HydratedDocument<AttendanceSession>;
export const AttendanceSessionSchema =
  SchemaFactory.createForClass(AttendanceSession);

AttendanceSessionSchema.index(
  { userId: 1 },
  {
    name: 'one_open_session_per_employee',
    unique: true,
    partialFilterExpression: { checkOutAt: null },
  },
);
AttendanceSessionSchema.index({ userId: 1, checkInAt: -1 });
