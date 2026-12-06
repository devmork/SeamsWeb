import { createFileRoute } from '@tanstack/react-router';
import { SchoolManagement } from '@/features/ceo/schools';

export const Route = createFileRoute('/_authenticated/ceo/schools')({
  component: () => <SchoolManagement />,
});
