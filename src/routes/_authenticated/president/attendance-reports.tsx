import { createFileRoute } from '@tanstack/react-router';
import { AttendanceReports } from '@/features/president/attendance-reports';

export const Route = createFileRoute('/_authenticated/president/attendance-reports')({
  component: () => <AttendanceReports />,
});
