import type { UserRole } from '@/features/auth/types';

/** Mirrors `SeamsApp.DTOs.User.UserResponse` (camelCase on the wire). */
export interface ManagedUser {
  id: number;
  userName: string | null;
  email: string | null;
  /** 1 = active, 0 = disabled. */
  isActive: number;
  /** The account's single application role, or null when unassigned. */
  role: UserRole | null;
}

/**
 * Roles a ceo can create/assign. Order is ascending privilege.
 * Ceos register new headmasters; headmasters manage students; presidents
 * manage events/attendance/officers; officers display the session QR.
 */
export const ASSIGNABLE_ROLES: UserRole[] = [
  'headmaster',
  'president',
  'officer',
  'student',
  'school_admin',
  'department_admin',
];

export const NO_ROLE = 'none' as const;

export function displayName(user: ManagedUser): string {
  return user.userName?.trim() || user.email || `User ${user.id}`;
}

export function initialsOf(user: ManagedUser): string {
  const name = displayName(user);
  const initials = name
    .split(/\s+/)
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
  return initials || '?';
}
