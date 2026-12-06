import { createFileRoute } from '@tanstack/react-router';
import { DepartmentManagement } from '@/features/school-admin/departments';

export const Route = createFileRoute('/_authenticated/school-admin/departments')({
  component: () => <DepartmentManagement />,
});
