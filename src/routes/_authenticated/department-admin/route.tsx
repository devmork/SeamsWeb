import { createFileRoute, Outlet } from '@tanstack/react-router';
import { requireRole } from '@/features/auth/guards';

export const Route = createFileRoute('/_authenticated/department-admin')({
  beforeLoad: () => requireRole('department_admin'),
  component: () => <Outlet />,
});
