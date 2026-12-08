import { redirect } from '@tanstack/react-router';
import { normalizeRole, type UserRole } from './types';
import { useAuthStore } from './Stores/AuthStore';

/** Where each role lands after login. */
export const ROLE_HOME: Record<UserRole, string> = {
  super_admin: '/super-admin/applicants',
  department_admin: '/department-admin/events',
  department_officer: '/department-officer/dashboard',
  student: '/student/dashboard',
};

/**
 * Route guard for a role-scoped area. The sidebar defines what each role sees;
 * this makes the URL enforce it, so a role that isn't listed here gets bounced
 * to its own home instead of reaching another role's screens.
 *
 * Throws a TanStack Router redirect — call it from a route's `beforeLoad`.
 */
export function requireRole(...roles: UserRole[]) {
  const { user, isAuthenticated } = useAuthStore.getState();
  const role = normalizeRole(user?.role);

  if (!user || !isAuthenticated() || !role) {
    useAuthStore.getState().clearAuth();
    throw redirect({ to: '/login' });
  }

  if (!roles.includes(role)) {
    throw redirect({ to: ROLE_HOME[role] });
  }
}
