import { redirect } from '@tanstack/react-router';
import { normalizeRole, type UserRole } from './types';
import { useAuthStore } from './Stores/AuthStore';

/** Where each role lands after login. */
export const ROLE_HOME: Record<UserRole, string> = {
  ceo: '/ceo/users',
  headmaster: '/headmaster/students',
  president: '/president/events',
  officer: '/officer/dashboard',
  student: '/student/dashboard',
  // Expand step: school_admin / department_admin are accepted role names but
  // have no dedicated screens yet (added in a later ticket). They land on the
  // nearest existing management console for now.
  school_admin: '/ceo/users',
  department_admin: '/officer/dashboard',
};

/**
 * Route guard for a role-scoped area. The sidebar defines what each role sees;
 * this makes the URL enforce it, so a role that isn't listed here gets bounced
 * to its own home instead of reaching another role's screens.
 *
 * Throws a TanStack Router redirect — call it from a route's `beforeLoad`.
 */
export function requireRole(...roles: UserRole[]) {
  const user = useAuthStore.getState().user;
  const role = normalizeRole(user?.role);

  if (!user || !roles.includes(role)) {
    throw redirect({ to: user ? ROLE_HOME[role] : '/login' });
  }
}
