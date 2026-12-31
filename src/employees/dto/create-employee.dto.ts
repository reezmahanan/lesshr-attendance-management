import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateEmployeeDto {
  @IsString()
  @Matches(/^[A-Za-z0-9_-]+$/)
  @MinLength(2)
  @MaxLength(30)
  employeeId: string;

  @IsString()
  @MinLength(2)
  @MaxLength(100)
  fullName: string;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(254)
  email: string;

  @IsString()
  @MinLength(3)
  @MaxLength(30)
  phone: string;

  @IsString()
  @MinLength(2)
  @MaxLength(80)
  department: string;

  @IsString()
  @MinLength(2)
  @MaxLength(80)
  designation: string;
}
