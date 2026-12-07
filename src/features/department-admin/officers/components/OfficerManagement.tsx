import { useEffect, useState } from 'react';
import { Plus, ShieldCheck } from 'lucide-react';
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
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { officerService } from '../services/officerService';
import { officerInitials, officerName, type ManagedOfficer } from '../types';
import CreateOfficerDialog from './CreateOfficerDialog';

function errorMessage(error: unknown, fallback: string): string {
  if (error && typeof error === 'object' && 'response' in error) {
    const data = (error as { response?: { data?: unknown } }).response?.data;
    if (data && typeof data === 'object') {
      if ('Error' in data && typeof data.Error === 'string' && data.Error) {
        return data.Error;
      }
      if ('errors' in data && data.errors && typeof data.errors === 'object') {
        const first = Object.values(
          data.errors as Record<string, unknown>,
        ).flat()[0];
        if (typeof first === 'string' && first) return first;
      }
    }
  }
  return fallback;
}

export default function OfficerManagement() {
  const [officers, setOfficers] = useState<ManagedOfficer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [officerToRemove, setOfficerToRemove] =
    useState<ManagedOfficer | null>(null);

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

  return (
    <div className="flex-1 min-w-0">
      <div className="pb-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <h1 className="text-[28px] font-semibold leading-[1.2] tracking-[-0.5px] text-foreground">Officers</h1>
            <p className="text-sm text-muted-foreground">
              Officers display the QR codes for your sessions and watch the live
              scan feed.
            </p>
          </div>
          <Button onClick={() => setIsCreateOpen(true)}>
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
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted hover:bg-muted">
                  <TableHead className="pl-6">Officer</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead className="text-right pr-6">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {officers.map((officer) => (
                  <TableRow key={officer.userId}>
                    <TableCell className="pl-6">
                      <div className="flex items-center gap-3">
                        <Avatar>
                          <AvatarFallback className="bg-muted text-muted-foreground">
                            {officerInitials(officer)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="font-medium text-foreground whitespace-nowrap">
                          {officerName(officer)}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-foreground/70 text-xs">
                      {officer.email ?? '—'}
                    </TableCell>
                    <TableCell className="pr-6 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={pendingId === officer.userId}
                        onClick={() => setOfficerToRemove(officer)}
                      >
                        Remove
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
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
