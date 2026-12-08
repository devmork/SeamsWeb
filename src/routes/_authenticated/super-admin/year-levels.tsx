import { createFileRoute } from '@tanstack/react-router';
import { YearLevelList } from '@/features/super-admin/programs-year-levels';

export const Route = createFileRoute('/_authenticated/super-admin/year-levels')({
  component: () => <YearLevelList />,
});

