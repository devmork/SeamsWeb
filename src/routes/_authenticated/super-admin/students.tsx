import { createFileRoute } from '@tanstack/react-router';
import { StudentManagement } from '@/features/super-admin/students';

export const Route = createFileRoute('/_authenticated/super-admin/students')({
  component: () => <StudentManagement />,
});
