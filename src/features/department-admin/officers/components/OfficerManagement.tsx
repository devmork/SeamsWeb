import { useEffect, useState } from 'react';
import { Plus, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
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

export default function OfficerManagement() {
  const [officers, setOfficers] = useState<ManagedOfficer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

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

  const handleRemove = async (officer: ManagedOfficer) => {
    setPendingId(officer.userId);
    try {
      await officerService.removeOfficer(officer.userId);
      setOfficers((prev) => prev.filter((o) => o.userId !== officer.userId));
      toast.success(`${officerName(officer)} was demoted back to student.`);
    } catch {
      toast.error('Could not remove the officer.');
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
            New officer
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
              Add an officer so someone can display the session QR.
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
                  <TableHead>Student ID</TableHead>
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
                    <TableCell className="text-foreground/70 text-xs">
                      {officer.schoolStudentId || '—'}
                    </TableCell>
                    <TableCell className="pr-6 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={pendingId === officer.userId}
                        onClick={() => void handleRemove(officer)}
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
    </div>
  );
}
