import { createFileRoute } from '@tanstack/react-router';
import { UserManagement } from '@/features/ceo/users';

export const Route = createFileRoute('/_authenticated/school-admin/accounts')({
  component: () => <UserManagement />,
});
