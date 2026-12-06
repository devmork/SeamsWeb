import { createFileRoute } from '@tanstack/react-router';
import { StudentManagement } from '@/features/headmaster/students';

export const Route = createFileRoute('/_authenticated/headmaster/students')({
  component: () => <StudentManagement />,
});
