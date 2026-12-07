import { createFileRoute } from '@tanstack/react-router';
import { ApplicantList } from '@/features/super-admin/applicants';

export const Route = createFileRoute('/_authenticated/super-admin/applicants')({
  component: () => <ApplicantList />,
});
