import { createFileRoute, Outlet } from '@tanstack/react-router';
import { requireRole } from '@/features/auth/guards';

export const Route = createFileRoute('/_authenticated/school-admin')({
  beforeLoad: () => requireRole('school_admin'),
  component: () => <Outlet />,
});
