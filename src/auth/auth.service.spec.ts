import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import {
  PasswordHasher,
  TokenService,
} from '@nestjs/authentication';
import { UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { User, UserRole } from '../users/user.schema';

describe('AuthService', () => {
  let service: AuthService;
  const query = {
    select: jest.fn().mockReturnThis(),
    exec: jest.fn(),
  };
  const updateQuery = {
    exec: jest.fn(),
  };
  const users = {
    findOne: jest.fn(),
    findById: jest.fn(),
    updateOne: jest.fn(),
  };
  const passwordHasher = {
    verify: jest.fn(),
    hash: jest.fn(),
  };
  const tokens = {
    issue: jest.fn(),
  };

  const employee = {
    id: 'employee-id',
    _id: 'employee-id',
    email: 'employee@example.com',
    passwordHash: 'stored-hash',
    role: UserRole.Employee,
    employeeId: 'E-001',
    fullName: 'Test Employee',
    phone: '55512345',
    department: 'Engineering',
    designation: 'Engineer',
    isActive: true,
    mustChangePassword: true,
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    users.findOne.mockReturnValue(query);

    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: getModelToken(User.name), useValue: users },
        { provide: PasswordHasher, useValue: passwordHasher },
        { provide: TokenService, useValue: tokens },
      ],
    }).compile();

    service = moduleRef.get(AuthService);
  });

  it('issues a token and returns no password hash on valid login', async () => {
    query.exec.mockResolvedValue(employee);
    passwordHasher.verify.mockResolvedValue(true);
    tokens.issue.mockResolvedValue({ accessToken: 'signed-token', expiresIn: 900 });

    const result = await service.login({
      email: ' EMPLOYEE@example.com ',
      password: 'temporary-password',
    });

    expect(users.findOne).toHaveBeenCalledWith({
      email: 'employee@example.com',
    });
    expect(result).toMatchObject({
      accessToken: 'signed-token',
      tokenType: 'Bearer',
      user: {
        email: 'employee@example.com',
        mustChangePassword: true,
      },
    });
    expect(result.user).not.toHaveProperty('passwordHash');
  });

  it('checks a dummy hash and rejects unknown accounts', async () => {
    query.exec.mockResolvedValue(null);
    passwordHasher.verify.mockResolvedValue(false);

    await expect(
      service.login({
        email: 'missing@example.com',
        password: 'some-password',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    expect(passwordHasher.verify).toHaveBeenCalledWith(
      'some-password',
      undefined,
    );
    expect(tokens.issue).not.toHaveBeenCalled();
  });

  it('changes the password and clears the temporary-password requirement', async () => {
    users.findById.mockReturnValue(query);
    users.updateOne.mockReturnValue(updateQuery);
    query.exec.mockResolvedValue(employee);
    updateQuery.exec.mockResolvedValue({ modifiedCount: 1 });
    passwordHasher.verify
      .mockResolvedValueOnce(true)
      .mockResolvedValueOnce(false);
    passwordHasher.hash.mockResolvedValue('new-stored-hash');

    await service.changePassword(
      {
        id: employee.id,
        email: employee.email,
        role: employee.role,
        employeeId: employee.employeeId,
        fullName: employee.fullName,
        phone: employee.phone,
        department: employee.department,
        designation: employee.designation,
        isActive: employee.isActive,
        mustChangePassword: employee.mustChangePassword,
      },
      {
        currentPassword: 'temporary-password',
        newPassword: 'a-new-password-long-enough',
      },
    );

    expect(users.updateOne).toHaveBeenCalledWith(
      { _id: employee._id, passwordHash: employee.passwordHash },
      {
        $set: {
          passwordHash: 'new-stored-hash',
          mustChangePassword: false,
        },
      },
    );
  });
});
