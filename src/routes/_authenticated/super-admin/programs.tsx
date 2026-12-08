import { createFileRoute } from '@tanstack/react-router';
import { ProgramList } from '@/features/super-admin/programs-year-levels';

export const Route = createFileRoute('/_authenticated/super-admin/programs')({
  component: () => <ProgramList />,
});

