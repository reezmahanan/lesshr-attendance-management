import { Policy } from '@nestjs/authorization';
import type { AuthenticatedUser } from './auth.types';
import { UserRole } from '../users/user.schema';

@Policy()
export class RolePolicy {
  admin(user: AuthenticatedUser | null): boolean {
    return user?.role === UserRole.Admin && !user.mustChangePassword;
  }

  employee(user: AuthenticatedUser | null): boolean {
    return user?.role === UserRole.Employee && !user.mustChangePassword;
  }
}
