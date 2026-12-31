import type { UserRole } from '../users/user.schema';
import type { UserResponse } from '../users/user-response';

export type AuthenticatedUser = UserResponse & { role: UserRole };

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: AuthenticatedUser;
    refreshTokens: false;
  }
}
