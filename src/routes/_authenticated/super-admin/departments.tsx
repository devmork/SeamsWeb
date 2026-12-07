import { createFileRoute } from '@tanstack/react-router';
import { DepartmentManagement } from '@/features/super-admin/departments';

export const Route = createFileRoute('/_authenticated/super-admin/departments')({
  component: () => <DepartmentManagement />,
});
