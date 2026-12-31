import type { UserDocument, UserRole } from './user.schema';

export interface UserResponse {
  id: string;
  email: string;
  role: UserRole;
  employeeId: string | null;
  fullName: string;
  phone: string | null;
  department: string | null;
  designation: string | null;
  isActive: boolean;
  mustChangePassword: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export function toUserResponse(user: UserDocument): UserResponse {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    employeeId: user.employeeId ?? null,
    fullName: user.fullName,
    phone: user.phone ?? null,
    department: user.department ?? null,
    designation: user.designation ?? null,
    isActive: user.isActive,
    mustChangePassword: user.mustChangePassword,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}
