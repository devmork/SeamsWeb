import { createFileRoute, Outlet } from '@tanstack/react-router';
import { requireRole } from '@/features/auth/guards';

export const Route = createFileRoute('/_authenticated/super-admin')({
  beforeLoad: () => requireRole('super_admin'),
  component: () => <Outlet />,
});
