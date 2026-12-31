export type UserRole = "admin" | "employee";

export interface User {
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
  createdAt?: string;
  updatedAt?: string;
}

export interface LoginResponse {
  accessToken: string;
  tokenType: "Bearer";
  user: User;
}

export interface AttendanceSession {
  id: string;
  checkInAt: string;
  checkOutAt: string | null;
}

export interface TodayAttendance {
  date: string;
  isCheckedIn: boolean;
  activeSession: AttendanceSession | null;
  sessions: AttendanceSession[];
}
