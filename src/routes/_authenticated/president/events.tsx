import { createFileRoute } from '@tanstack/react-router';
import { EventManagement } from '@/features/president/events';

export const Route = createFileRoute('/_authenticated/president/events')({
  component: () => <EventManagement />,
});
