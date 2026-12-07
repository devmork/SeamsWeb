import { createFileRoute } from '@tanstack/react-router';
import { UserManagement } from '@/features/super-admin/accounts';

export const Route = createFileRoute('/_authenticated/super-admin/accounts')({
  component: () => <UserManagement />,
});
