import { useEffect, useState, type ReactNode } from 'react';
import { Loader2, Search, UserCog } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { getCurrentUser } from '@/features/auth/services/AuthService';
import { userService } from '../services/userService';
import {
  displayName,
  initialsOf,
  type ManagedUser,
} from '../types';

function errorMessage(error: unknown, fallback: string): string {
  if (error && typeof error === 'object' && 'response' in error) {
    const data = (error as { response?: { data?: unknown } }).response?.data;
    if (data && typeof data === 'object' && 'Error' in data) {
      const message = (data as { Error?: unknown }).Error;
      if (typeof message === 'string' && message) return message;
    }
  }
  return fallback;
}

function StateCard({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
        <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
          {icon}
        </div>
        <div className="space-y-1">
          <p className="text-base font-semibold text-foreground">{title}</p>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function TableSkeleton() {
  return (
    <Card>
      <CardContent className="p-0">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="flex items-center gap-4 border-b border-border px-6 py-4 last:border-0"
          >
            <Skeleton className="size-9 shrink-0 rounded-full" />
            <Skeleton className="h-4 flex-1" />
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export default function UserManagement() {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [query, setQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isReloading, setIsReloading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingUserId, setPendingUserId] = useState<number | null>(null);

  // Activation changes are Super Admin-only on the backend. There is no
  // direct account creation or role-change door here: accounts arrive via
  // department registration, officer invitation, or an approved student
  // application, and the backend refuses every role change.
  const currentUser = getCurrentUser();
  const canDeactivate = currentUser?.role === 'super_admin';

  const loadUsers = async () => {
    setIsReloading(true);
    setError(null);
    try {
      setUsers(await userService.getUsers());
    } catch (err) {
      setError(
        errorMessage(err, 'Failed to load users. Please try again.'),
      );
    } finally {
      setIsLoading(false);
      setIsReloading(false);
    }
  };

  useEffect(() => {
    void loadUsers();
  }, []);

  const filtered = users.filter((user) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      displayName(user).toLowerCase().includes(q) ||
      (user.email?.toLowerCase().includes(q) ?? false)
    );
  });

  const handleActiveToggle = async (user: ManagedUser) => {
    const next = user.isActive === 1 ? 0 : 1;
    setPendingUserId(user.id);
    try {
      const updated = await userService.setActive(user.id, next);
      setUsers((prev) =>
        prev.map((u) =>
          u.id === user.id ? { ...u, isActive: updated.isActive } : u,
        ),
      );
      toast.success(
        `${displayName(user)} is now ${next === 1 ? 'active' : 'deactivated'}.`,
      );
    } catch (err) {
      toast.error(errorMessage(err, 'Could not update the account.'));
    } finally {
      setPendingUserId(null);
    }
  };

  return (
    <div className="flex-1 min-w-0">
      <div className="pb-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <h1 className="text-[28px] font-semibold leading-[1.2] tracking-[-0.5px] text-foreground">Accounts</h1>
            <p className="text-sm text-muted-foreground">
              Browse accounts and activate or deactivate them. Accounts are
              created through department registration, officer invitation, or
              approved student applications.
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground/60" />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name or email…"
              aria-label="Search users"
              className="pl-9"
            />
          </div>
        </div>
      </div>

      {isLoading ? (
        <TableSkeleton />
      ) : error ? (
        <StateCard
          icon={<UserCog className="size-5" />}
          title="Couldn't load users"
          description={error}
        />
      ) : filtered.length === 0 ? (
        <StateCard
          icon={<UserCog className="size-5" />}
          title={query ? 'No users found' : 'No users yet'}
          description={
            query
              ? 'Try a different name or email.'
              : 'Accounts appear here once they register and sign in.'
          }
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            {isReloading && (
              <div className="flex items-center gap-2 border-b border-border px-6 py-2 text-xs text-muted-foreground">
                <Loader2 className="size-3 animate-spin" /> Refreshing…
              </div>
            )}
            <Table>
              <TableHeader>
                <TableRow className="bg-muted hover:bg-muted">
                  <TableHead className="pl-6 w-12">#</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead className="text-right pr-6">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((user, index) => {
                  const isPending = pendingUserId === user.id;
                  const isSelf = currentUser?.id === user.id;
                  // The backend refuses self-deactivation (409) and refuses
                  // to deactivate the super admin seat — keep those controls
                  // visibly unavailable instead of offering a doomed action.
                  // Reactivation of any other account stays available.
                  const deactivateBlocked =
                    user.isActive === 1 &&
                    (isSelf || user.role === 'super_admin');
                  return (
                    <TableRow key={user.id}>
                      <TableCell className="pl-6 text-muted-foreground/60 text-xs">
                        {index + 1}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar>
                            <AvatarFallback className="bg-muted text-muted-foreground">
                              {initialsOf(user)}
                            </AvatarFallback>
                          </Avatar>
                          <span className="font-medium text-foreground whitespace-nowrap">
                            {displayName(user)}
                          </span>
                          {isSelf && (
                            <Badge variant="outline">You</Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-foreground/70">
                        {user.email ?? '—'}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={user.isActive === 1 ? 'success' : 'secondary'}
                        >
                          {user.isActive === 1 ? 'Active' : 'Disabled'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {user.role ? (
                          <Badge variant="outline">{user.role}</Badge>
                        ) : (
                          <span className="text-muted-foreground/60 text-sm">None</span>
                        )}
                      </TableCell>
                      <TableCell className="pr-6 text-right">
                        {canDeactivate && (
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={isPending || deactivateBlocked}
                            title={
                              deactivateBlocked
                                ? isSelf
                                  ? 'You cannot deactivate your own account.'
                                  : 'The super admin seat cannot be deactivated.'
                                : undefined
                            }
                            onClick={() => void handleActiveToggle(user)}
                          >
                            {user.isActive === 1 ? 'Deactivate' : 'Reactivate'}
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {!isLoading && !error && filtered.length > 0 && (
        <div className="px-2 py-3 text-xs text-muted-foreground/60 text-right">
          Showing {filtered.length} of {users.length} user
          {users.length !== 1 ? 's' : ''}
        </div>
      )}
    </div>
  );
}
