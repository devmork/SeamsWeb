import { createFileRoute } from '@tanstack/react-router';
import UserManagement from '@/features/ceo/users/components/UserManagement';

export const Route = createFileRoute('/_authenticated/ceo/users')({
  component: () => <UserManagement />,
});
