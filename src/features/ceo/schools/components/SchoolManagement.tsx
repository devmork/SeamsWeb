import { useEffect, useState } from 'react';
import { Building2, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { schoolService } from '../services/schoolService';
import {
  SUBSCRIPTION_STATUSES,
  schoolAccessLabel,
  subscriptionVariant,
  type ManagedSchool,
  type SubscriptionStatus,
} from '../types';
import RegisterSchoolDialog from './RegisterSchoolDialog';
import ReinviteAdminDialog from './ReinviteAdminDialog';

function TableSkeleton() {
  return (
    <Card>
      <CardContent className="p-0">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="flex items-center gap-4 border-b border-border px-6 py-4 last:border-0"
          >
            <Skeleton className="h-4 flex-1" />
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export default function SchoolManagement() {
  const [schools, setSchools] = useState<ManagedSchool[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [reinviteSchool, setReinviteSchool] = useState<ManagedSchool | null>(null);

  const loadSchools = async () => {
    setError(null);
    try {
      setSchools(await schoolService.getSchools());
    } catch {
      setError('Failed to load schools. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadSchools();
  }, []);

  const replace = (updated: ManagedSchool) =>
    setSchools((prev) =>
      prev.map((s) => (s.schoolId === updated.schoolId ? updated : s)),
    );

  const handleStatusChange = async (
    school: ManagedSchool,
    status: SubscriptionStatus,
  ) => {
    if (status === school.subscriptionStatus) return;
    setPendingId(school.schoolId);
    try {
      replace(await schoolService.updateSubscription(school.schoolId, status));
      toast.success(`${school.name}: subscription is now ${status}.`);
    } catch {
      toast.error('Could not update the subscription.');
    } finally {
      setPendingId(null);
    }
  };

  const handleActiveToggle = async (school: ManagedSchool) => {
    const next = school.active === 1 ? 0 : 1;
    setPendingId(school.schoolId);
    try {
      replace(await schoolService.setActive(school.schoolId, next));
      toast.success(`${school.name} is now ${next === 1 ? 'open' : 'closed'}.`);
    } catch {
      toast.error('Could not update the school.');
    } finally {
      setPendingId(null);
    }
  };

  return (
    <div className="flex-1 min-w-0">
      <div className="pb-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <h1 className="text-[28px] font-semibold leading-[1.2] tracking-[-0.5px] text-foreground">Schools</h1>
            <p className="text-sm text-muted-foreground">
              Register schools, track their subscriptions, and control access.
            </p>
          </div>
          <Button onClick={() => setIsRegisterOpen(true)}>
            <Plus className="size-4" />
            Register school
          </Button>
        </div>
      </div>

      {isLoading ? (
        <TableSkeleton />
      ) : error ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 px-6 py-16 text-center">
            <Building2 className="size-5 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">{error}</p>
          </CardContent>
        </Card>
      ) : schools.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 px-6 py-16 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Building2 className="size-5" />
            </div>
            <p className="text-base font-semibold text-foreground">No schools yet</p>
            <p className="text-sm text-muted-foreground">
              Register the first school to start onboarding.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted hover:bg-muted">
                  <TableHead className="pl-6">School</TableHead>
                  <TableHead>Admin</TableHead>
                  <TableHead>Email domains</TableHead>
                  <TableHead>Access</TableHead>
                  <TableHead>Subscription</TableHead>
                  <TableHead className="text-right pr-6">School state</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {schools.map((school) => {
                  const isPending = pendingId === school.schoolId;
                  return (
                    <TableRow key={school.schoolId}>
                      <TableCell className="pl-6 font-medium text-foreground whitespace-nowrap">
                        {school.name}
                      </TableCell>
                      <TableCell className="text-foreground/70 text-xs">
                        {school.adminEmail ?? '—'}
                      </TableCell>
                      <TableCell className="text-foreground/70 text-xs">
                        {school.emailDomains.join(', ') || '—'}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                        {schoolAccessLabel(school)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Badge variant={subscriptionVariant(school.subscriptionStatus)}>
                            {school.subscriptionStatus}
                          </Badge>
                          <Select
                            value={school.subscriptionStatus}
                            disabled={isPending}
                            onValueChange={(next) =>
                              void handleStatusChange(school, next as SubscriptionStatus)
                            }
                          >
                            <SelectTrigger
                              className="w-32"
                              aria-label={`Subscription status for ${school.name}`}
                            >
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {SUBSCRIPTION_STATUSES.map((status) => (
                                <SelectItem key={status} value={status}>
                                  {status}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </TableCell>
                      <TableCell className="pr-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={isPending}
                            onClick={() => setReinviteSchool(school)}
                          >
                            Re-invite admin
                          </Button>
                          <Button
                            variant={school.active === 1 ? 'outline' : 'default'}
                            size="sm"
                            disabled={isPending}
                            onClick={() => void handleActiveToggle(school)}
                          >
                            {school.active === 1 ? 'Close school' : 'Reopen school'}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <RegisterSchoolDialog
        open={isRegisterOpen}
        onClose={() => setIsRegisterOpen(false)}
        onCreated={() => void loadSchools()}
      />

      <ReinviteAdminDialog
        school={reinviteSchool}
        onClose={() => setReinviteSchool(null)}
      />
    </div>
  );
}
