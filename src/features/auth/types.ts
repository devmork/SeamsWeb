export type UserRole =
  | 'super_admin'
  | 'department_admin'
  | 'department_officer'
  | 'student';

export interface User {
  id: number;
  name: string;
  email: string;
  avatar: string | null;
  role: UserRole;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface SignupResponse {
  applicationId: number;
  email: string;
  status: number;
}

/**
 * Mirrors `SeamsApp.DTOs.Auth.LoginResponse` (camelCase on the wire).
 * Sign-in returns a short-lived bearer access token and its expiry instant,
 * plus an opaque refresh token and its absolute expiry. The refresh token is
 * rotated on every refresh. The current-user response leaves the token fields null.
 */
export interface AuthResponse {
  userId: number;
  email: string;
  role: string;
  accessToken?: string | null;
  expiresAt?: string | null;
  refreshToken?: string | null;
  refreshTokenExpiresAt?: string | null;
}

export interface SignupData {
  firstName: string;
  middleName?: string;
  lastName: string;
  email: string;
  suffix?: string;
  schoolStudentId: string;
  yearLevelId: number;
  programId: number;
}

export type PersonalInfoData = {
  firstName: string;
  middleName: string;
  lastName: string;
  suffix: string;
  email: string;
};

export type SchoolInfoData = {
  studentId: string;
  yearLevelId: string;
  programId: string;
};

/** Every application role, in display order. The single role-list source. */
export const USER_ROLES: UserRole[] = [
  'super_admin',
  'department_admin',
  'department_officer',
  'student',
];

/** Backend roles are lowercase; unknown or malformed roles are rejected. */
export function normalizeRole(
  role: string | null | undefined,
): UserRole | null {
  const normalized = role?.trim().toLowerCase() as UserRole | undefined;
  return normalized && USER_ROLES.includes(normalized) ? normalized : null;
}

/** The user profile carried by a sign-in, refresh, or current-user response. */
export function authResponseToUser(response: AuthResponse): User | null {
  const role = normalizeRole(response.role);
  if (!role) return null;

  return {
    id: response.userId,
    name: response.email.split('@')[0],
    email: response.email,
    role,
    avatar: null,
  };
}
