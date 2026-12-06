import { createFileRoute } from '@tanstack/react-router';
import { StudentManagement } from '@/features/school-admin/students';

export const Route = createFileRoute('/_authenticated/school-admin/students')({
  component: () => <StudentManagement />,
});
