import { useEffect, useState } from 'react';
import { Plus, Search, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { ResponsiveTable } from '@/shared/components/ResponsiveTable';
import { errorMessage } from '@/lib/errorMessage';
import { officerService } from '../services/officerService';
import { officerInitials, officerName, type ManagedOfficer } from '../types';
import CreateOfficerDialog from './CreateOfficerDialog';

export default function OfficerManagement() {
  const [officers, setOfficers] = useState<ManagedOfficer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [officerToRemove, setOfficerToRemove] =
    useState<ManagedOfficer | null>(null);
  const [query, setQuery] = useState('');

  const load = async () => {
    setError(null);
    try {
      setOfficers(await officerService.getOfficers());
    } catch {
      setError('Failed to load officers. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleRemove = async () => {
    if (!officerToRemove || pendingId !== null) return;
    const officer = officerToRemove;
    setPendingId(officer.userId);
    try {
      await officerService.removeOfficer(officer.userId);
      setOfficers((prev) => prev.filter((o) => o.userId !== officer.userId));
      setOfficerToRemove(null);
      toast.success(`${officerName(officer)}'s account was removed.`);
    } catch (err) {
      setOfficerToRemove(null);
      toast.error(
        errorMessage(err, 'Could not remove the officer account.'),
      );
    } finally {
      setPendingId(null);
    }
  };

  const filteredOfficers = officers.filter((officer) => {
    const q = query.trim().toLowerCase();
    return (
      !q ||
      officerName(officer).toLowerCase().includes(q) ||
      (officer.email ?? '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="flex-1 min-w-0">
      <div className="pb-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground/60" />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search officers…"
              aria-label="Search officers"
              className="pl-9"
            />
          </div>
          <Button className="shrink-0" onClick={() => setIsCreateOpen(true)}>
            <Plus className="size-4" />
            Invite officer
          </Button>
        </div>
      </div>

      {isLoading ? (
        <Card>
          <CardContent className="flex flex-col gap-3 p-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-8 w-full" />
            ))}
          </CardContent>
        </Card>
      ) : error ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 px-6 py-16 text-center">
            <ShieldCheck className="size-5 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">{error}</p>
          </CardContent>
        </Card>
      ) : officers.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 px-6 py-16 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <ShieldCheck className="size-5" />
            </div>
            <p className="text-base font-semibold text-foreground">No officers yet</p>
            <p className="text-sm text-muted-foreground">
              Invite an officer so someone can display the session QR.
            </p>
          </CardContent>
        </Card>
      ) : (
        <ResponsiveTable
          ariaLabel="Officers"
          items={filteredOfficers}
          rowKey={(officer) => officer.userId}
          minWidth="560px"
          emptyState={
            <Card>
              <CardContent className="px-6 py-12 text-center text-sm text-muted-foreground">
                No officers match your search.
              </CardContent>
            </Card>
          }
          columns={[
            {
              id: 'officer',
              header: 'Officer',
              primary: true,
              cell: (officer) => (
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar className="shrink-0">
                    <AvatarFallback className="bg-muted text-muted-foreground">
                      {officerInitials(officer)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="font-medium break-words text-foreground">
                    {officerName(officer)}
                  </span>
                </div>
              ),
            },
            {
              id: 'email',
              header: 'Email',
              className: 'text-xs text-foreground/70',
              cell: (officer) => officer.email ?? '—',
            },
          ]}
          actions={(officer) => (
            <Button
              variant="outline"
              size="sm"
              disabled={pendingId === officer.userId}
              onClick={() => setOfficerToRemove(officer)}>
              Remove
            </Button>
          )}
        />
      )}

      <CreateOfficerDialog
        open={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreated={() => void load()}
      />

      <AlertDialog
        open={officerToRemove !== null}
        onOpenChange={(next) => {
          if (!next && pendingId === null) setOfficerToRemove(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove officer account?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes the officer account for{' '}
              <span className="font-medium text-foreground">
                {officerToRemove
                  ? officerName(officerToRemove)
                  : ''}
              </span>
              {officerToRemove?.email
                ? ` (${officerToRemove.email})`
                : ''}
              . This cannot be undone — the officer will no longer be able
              to sign in. The email address can be used for a fresh invite
              afterwards.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pendingId !== null}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={pendingId !== null}
              onClick={(e) => {
                // Keep the confirmation open until the delete settles.
                e.preventDefault();
                void handleRemove();
              }}
            >
              {pendingId !== null ? 'Removing…' : 'Remove account'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
