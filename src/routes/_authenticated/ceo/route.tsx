import { createFileRoute, Outlet } from '@tanstack/react-router';
import { requireRole } from '@/features/auth/guards';

export const Route = createFileRoute('/_authenticated/ceo')({
  beforeLoad: () => requireRole('ceo'),
  component: () => <Outlet />,
});
