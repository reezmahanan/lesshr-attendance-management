import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { PasswordHasher } from '@nestjs/authentication';
import { EmployeesService } from './employees.service';
import { User, UserRole } from '../users/user.schema';

describe('EmployeesService', () => {
  let service: EmployeesService;
  const users = {
    create: jest.fn(),
  };
  const passwordHasher = {
    hash: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    passwordHasher.hash.mockResolvedValue('stored-hash');

    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        EmployeesService,
        { provide: getModelToken(User.name), useValue: users },
        { provide: PasswordHasher, useValue: passwordHasher },
      ],
    }).compile();

    service = moduleRef.get(EmployeesService);
  });

  it('creates an employee with a hashed temporary password and forces its change', async () => {
    users.create.mockImplementation(async (values: Record<string, unknown>) => ({
      ...values,
      id: 'employee-id',
    }));

    const result = await service.create({
      employeeId: ' e-001 ',
      fullName: ' Test Employee ',
      email: ' EMPLOYEE@example.com ',
      phone: ' 55512345 ',
      department: ' Engineering ',
      designation: ' Engineer ',
    });

    expect(users.create).toHaveBeenCalledWith(
      expect.objectContaining({
        employeeId: 'E-001',
        email: 'employee@example.com',
        fullName: 'Test Employee',
        passwordHash: 'stored-hash',
        role: UserRole.Employee,
        isActive: true,
        mustChangePassword: true,
      }),
    );
    expect(result.temporaryPassword).toEqual(expect.any(String));
    expect(result.employee).not.toHaveProperty('passwordHash');
  });
});
