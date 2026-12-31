import { AuthenticatedUser } from './auth.types';
import { RolePolicy } from './role.policy';
import { UserRole } from '../users/user.schema';

describe('RolePolicy', () => {
  const policy = new RolePolicy();
  const user: AuthenticatedUser = {
    id: 'user-id',
    email: 'user@example.com',
    role: UserRole.Admin,
    employeeId: null,
    fullName: 'Test User',
    phone: null,
    department: null,
    designation: null,
    isActive: true,
    mustChangePassword: false,
  };

  it('allows only an active admin who has changed the temporary password', () => {
    expect(policy.admin(user)).toBe(true);
    expect(policy.admin({ ...user, role: UserRole.Employee })).toBe(false);
    expect(policy.admin({ ...user, mustChangePassword: true })).toBe(false);
    expect(policy.admin(null)).toBe(false);
  });

  it('allows employee actions only for employees who changed their password', () => {
    expect(
      policy.employee({ ...user, role: UserRole.Employee }),
    ).toBe(true);
    expect(
      policy.employee({
        ...user,
        role: UserRole.Employee,
        mustChangePassword: true,
      }),
    ).toBe(false);
    expect(policy.employee(null)).toBe(false);
  });
});
