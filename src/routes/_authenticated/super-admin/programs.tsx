import { createFileRoute } from '@tanstack/react-router';
import { ProgramYearLevelManagement } from '@/features/super-admin/programs-year-levels';

export const Route = createFileRoute('/_authenticated/super-admin/programs')({
  component: () => <ProgramYearLevelManagement />,
});
