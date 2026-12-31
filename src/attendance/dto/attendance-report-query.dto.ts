import { IsMongoId, Matches } from 'class-validator';

export class AttendanceReportQueryDto {
  @IsMongoId()
  employeeId: string;

  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/)
  month: string;
}
