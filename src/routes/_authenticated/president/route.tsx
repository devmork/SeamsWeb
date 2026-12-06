import { createFileRoute, Outlet } from '@tanstack/react-router';
import { requireRole } from '@/features/auth/guards';

export const Route = createFileRoute('/_authenticated/president')({
  beforeLoad: () => requireRole('president'),
  component: () => <Outlet />,
});
