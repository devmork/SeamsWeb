import { createFileRoute } from '@tanstack/react-router';
import { ScanAttendance } from '@/features/student/scan';

export const Route = createFileRoute(
  '/_authenticated/student/scan-attendance',
)({
  component: ScanAttendance,
});
