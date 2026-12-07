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
 * Every role an account can display. Accounts arrive through their single
 * creation door (seeded super admin, department registration, officer
 * invite, approved student application) — there is no direct creation or
 * role-change control to offer here.
 */
export const KNOWN_ROLES: UserRole[] = [
  'super_admin',
  'department_admin',
  'department_officer',
  'student',
];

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
