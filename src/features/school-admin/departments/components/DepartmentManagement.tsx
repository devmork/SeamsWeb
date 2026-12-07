import { useEffect, useState } from 'react';
import { Building2, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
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
import { departmentService } from '../services/departmentService';
import type { ManagedDepartment } from '../types';
import CreateDepartmentDialog from './CreateDepartmentDialog';

export default function DepartmentManagement() {
  const [departments, setDepartments] = useState<ManagedDepartment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const load = async () => {
    setError(null);
    try {
      setDepartments(await departmentService.getDepartments());
    } catch {
      setError('Failed to load departments. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleToggle = async (department: ManagedDepartment) => {
    const next = department.status === 1 ? 0 : 1;
    setPendingId(department.departmentId);
    try {
      const updated = await departmentService.updateDepartment(
        department.departmentId,
        { status: next },
      );
      setDepartments((prev) =>
        prev.map((d) =>
          d.departmentId === updated.departmentId ? updated : d,
        ),
      );
      toast.success(
        `${department.name} is now ${next === 1 ? 'active' : 'inactive'}.`,
      );
    } catch {
      toast.error('Could not update the department.');
    } finally {
      setPendingId(null);
    }
  };

  return (
    <div className="flex-1 min-w-0">
      <div className="pb-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <h1 className="text-[28px] font-semibold leading-[1.2] tracking-[-0.5px] text-foreground">Departments</h1>
            <p className="text-sm text-muted-foreground">
              Each department is run by one admin and stages its own events.
            </p>
          </div>
          <Button onClick={() => setIsCreateOpen(true)}>
            <Plus className="size-4" />
            New department
          </Button>
        </div>
      </div>

      {isLoading ? (
        <Card>
          <CardContent className="flex flex-col gap-3 p-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-8 w-full" />
            ))}
          </CardContent>
        </Card>
      ) : error ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 px-6 py-16 text-center">
            <Building2 className="size-5 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">{error}</p>
          </CardContent>
        </Card>
      ) : departments.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 px-6 py-16 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Building2 className="size-5" />
            </div>
            <p className="text-base font-semibold text-foreground">No departments yet</p>
            <p className="text-sm text-muted-foreground">
              Create the first department to start staffing events.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted hover:bg-muted">
                  <TableHead className="pl-6">Department</TableHead>
                  <TableHead>Admin</TableHead>
                  <TableHead>Officers</TableHead>
                  <TableHead>Events</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right pr-6">State</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {departments.map((department) => (
                  <TableRow key={department.departmentId}>
                    <TableCell className="pl-6">
                      <div className="font-medium text-foreground">{department.name}</div>
                      {department.description && (
                        <div className="text-xs text-muted-foreground">
                          {department.description}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-foreground/70 text-xs">
                      {department.adminEmail ?? '—'}
                    </TableCell>
                    <TableCell className="tabular-nums text-foreground/70">
                      {department.officerCount}
                    </TableCell>
                    <TableCell className="tabular-nums text-foreground/70">
                      {department.eventCount}
                    </TableCell>
                    <TableCell>
                      <Badge variant={department.status === 1 ? 'success' : 'secondary'}>
                        {department.status === 1 ? 'Active' : 'Inactive'}
                      </Badge>
                    </TableCell>
                    <TableCell className="pr-6 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={pendingId === department.departmentId}
                        onClick={() => void handleToggle(department)}
                      >
                        {department.status === 1 ? 'Deactivate' : 'Activate'}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <CreateDepartmentDialog
        open={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreated={() => void load()}
      />
    </div>
  );
}
