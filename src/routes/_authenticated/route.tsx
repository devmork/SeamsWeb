import { createFileRoute, redirect } from '@tanstack/react-router';
import AuthenticatedLayout from '@/shared/layouts/AuthenticatedLayout';
import { validatePersistedAuth } from '@/features/auth/services/AuthService';

export const Route = createFileRoute('/_authenticated')({
  beforeLoad: async () => {
    if (!(await validatePersistedAuth())) {
      throw redirect({ to: '/login' });
    }
  },
  component: AuthenticatedLayout,
});
