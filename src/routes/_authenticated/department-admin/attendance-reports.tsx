import { createFileRoute } from '@tanstack/react-router';
import { AttendanceReports } from '@/features/department-admin/attendance-reports';

export const Route = createFileRoute('/_authenticated/department-admin/attendance-reports')({
  component: () => <AttendanceReports />,
});
