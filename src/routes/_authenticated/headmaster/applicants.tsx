import { createFileRoute } from '@tanstack/react-router';
import { ApplicantList } from '@/features/headmaster/applicants';

export const Route = createFileRoute('/_authenticated/headmaster/applicants')({
  component: () => <ApplicantList />,
});
