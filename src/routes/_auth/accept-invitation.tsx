import { createFileRoute } from '@tanstack/react-router';
import AcceptInvitation from '@/features/auth/components/AcceptInvitation';

type AcceptInvitationSearch = { token: string };

export const Route = createFileRoute('/_auth/accept-invitation')({
  validateSearch: (search: Record<string, unknown>): AcceptInvitationSearch => ({
    token: (search.token as string) ?? '',
  }),
  component: AcceptInvitationRoute,
});

function AcceptInvitationRoute() {
  const { token } = Route.useSearch();
  return <AcceptInvitation token={token} />;
}
