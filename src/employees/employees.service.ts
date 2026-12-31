import { randomBytes } from 'node:crypto';
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { PasswordHasher } from '@nestjs/authentication';
import { Types } from 'mongoose';
import type { Model } from 'mongoose';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { EmployeeSearchDto } from './dto/employee-search.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';
import { User, UserRole } from '../users/user.schema';
import { toUserResponse } from '../users/user-response';

@Injectable()
export class EmployeesService {
  constructor(
    @InjectModel(User.name) private readonly users: Model<User>,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async create(dto: CreateEmployeeDto) {
    const temporaryPassword = randomBytes(24).toString('base64url');
    const passwordHash = await this.passwordHasher.hash(temporaryPassword);

    try {
      const employee = await this.users.create({
        employeeId: dto.employeeId.trim().toUpperCase(),
        fullName: dto.fullName.trim(),
        email: dto.email.trim().toLowerCase(),
        phone: dto.phone.trim(),
        department: dto.department.trim(),
        designation: dto.designation.trim(),
        passwordHash,
        role: UserRole.Employee,
        isActive: true,
        mustChangePassword: true,
      });

      return {
        employee: toUserResponse(employee),
        temporaryPassword,
      };
    } catch (error) {
      if (this.isDuplicateKeyError(error)) {
        throw new ConflictException(
          'An employee with this email or employee ID already exists',
        );
      }
      throw error;
    }
  }

  async list(query: EmployeeSearchDto) {
    const search = query.search?.trim();
    const escapedSearch = search?.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    const searchFilter = search
      ? {
          $or: [
            { fullName: { $regex: escapedSearch, $options: 'i' } },
            { email: { $regex: escapedSearch, $options: 'i' } },
            { employeeId: { $regex: escapedSearch, $options: 'i' } },
          ],
        }
      : {};

    const employees = await this.users
      .find({ role: UserRole.Employee, ...searchFilter })
      .sort({ fullName: 1 })
      .limit(100)
      .exec();
    return employees.map(toUserResponse);
  }

  async findOne(id: string) {
    const employee = await this.findEmployeeById(id);
    return toUserResponse(employee);
  }

  async update(id: string, dto: UpdateEmployeeDto) {
    const update: Partial<User> = {};

    if (dto.employeeId !== undefined) {
      update.employeeId = dto.employeeId.trim().toUpperCase();
    }
    if (dto.fullName !== undefined) update.fullName = dto.fullName.trim();
    if (dto.email !== undefined) update.email = dto.email.trim().toLowerCase();
    if (dto.phone !== undefined) update.phone = dto.phone.trim();
    if (dto.department !== undefined) update.department = dto.department.trim();
    if (dto.designation !== undefined) {
      update.designation = dto.designation.trim();
    }

    try {
      const employee = await this.users
        .findOneAndUpdate(
          { _id: this.toObjectId(id), role: UserRole.Employee },
          { $set: update },
          { new: true, runValidators: true },
        )
        .exec();

      if (!employee) {
        throw new NotFoundException('Employee not found');
      }

      return toUserResponse(employee);
    } catch (error) {
      if (this.isDuplicateKeyError(error)) {
        throw new ConflictException(
          'An employee with this email or employee ID already exists',
        );
      }
      throw error;
    }
  }

  async deactivate(id: string) {
    const employee = await this.users
      .findOneAndUpdate(
        { _id: this.toObjectId(id), role: UserRole.Employee },
        { $set: { isActive: false } },
        { new: true },
      )
      .exec();

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    return toUserResponse(employee);
  }

  private async findEmployeeById(id: string) {
    const employee = await this.users
      .findOne({ _id: this.toObjectId(id), role: UserRole.Employee })
      .exec();

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    return employee;
  }

  private toObjectId(id: string): Types.ObjectId {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException('Employee not found');
    }
    return new Types.ObjectId(id);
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
