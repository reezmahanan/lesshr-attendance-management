import { IsOptional, IsString, MaxLength } from 'class-validator';

export class EmployeeSearchDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
}
