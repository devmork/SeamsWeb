import { createFileRoute } from '@tanstack/react-router';
import { EventManagement } from '@/features/department-admin/events';

export const Route = createFileRoute('/_authenticated/department-admin/events')({
  component: () => <EventManagement />,
});
