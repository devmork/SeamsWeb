import { createFileRoute } from '@tanstack/react-router';
import ScanQR from '@/features/department-officer/scan/components/ScanQR';

export const Route = createFileRoute('/_authenticated/department-officer/dashboard')({
  component: ScanQR,
});
