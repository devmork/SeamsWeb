import { createFileRoute } from '@tanstack/react-router';
import { ApplicantList } from '@/features/school-admin/applicants';

export const Route = createFileRoute('/_authenticated/school-admin/applicants')({
  component: () => <ApplicantList />,
});
