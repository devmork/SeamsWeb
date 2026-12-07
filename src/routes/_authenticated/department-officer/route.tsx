import { createFileRoute, Outlet } from '@tanstack/react-router';
import { requireRole } from '@/features/auth/guards';

export const Route = createFileRoute('/_authenticated/department-officer')({
  beforeLoad: () => requireRole('department_officer'),
  component: () => <Outlet />,
});
