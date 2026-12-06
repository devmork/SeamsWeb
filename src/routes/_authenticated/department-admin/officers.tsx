import { createFileRoute } from '@tanstack/react-router';
import { OfficerManagement } from '@/features/department-admin/officers';

export const Route = createFileRoute('/_authenticated/department-admin/officers')({
  component: () => <OfficerManagement />,
});
