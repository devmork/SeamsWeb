import { useEffect, useState } from 'react';
import { Building2, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ResponsiveTable } from '@/shared/components/ResponsiveTable';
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
            <p className="text-base font-semibold text-foreground">
              No departments yet
            </p>
            <p className="text-sm text-muted-foreground">
              Create the first department to start staffing events.
            </p>
          </CardContent>
        </Card>
      ) : (
        <ResponsiveTable
          ariaLabel="Departments"
          items={departments}
          rowKey={(department) => department.departmentId}
          minWidth="720px"
          columns={[
            {
              id: 'department',
              header: 'Department',
              primary: true,
              cell: (department) => (
                <>
                  <div className="font-medium text-foreground">
                    {department.name}
                  </div>
                  {department.description ? (
                    <div className="text-xs text-muted-foreground">
                      {department.description}
                    </div>
                  ) : null}
                </>
              ),
            },
            {
              id: 'admin',
              header: 'Admin',
              className: 'text-xs text-foreground/70',
              cell: (department) => department.adminEmail ?? '—',
            },
            {
              id: 'officers',
              header: 'Officers',
              className: 'tabular-nums text-foreground/70',
              cell: (department) => department.officerCount,
            },
            {
              id: 'events',
              header: 'Events',
              className: 'tabular-nums text-foreground/70',
              cell: (department) => department.eventCount,
            },
            {
              id: 'status',
              header: 'Status',
              cell: (department) => (
                <Badge
                  variant={department.status === 1 ? 'success' : 'secondary'}>
                  {department.status === 1 ? 'Active' : 'Inactive'}
                </Badge>
              ),
            },
          ]}
          actions={(department) => (
            <Button
              variant="outline"
              size="sm"
              disabled={pendingId === department.departmentId}
              onClick={() => void handleToggle(department)}>
              {department.status === 1 ? 'Deactivate' : 'Activate'}
            </Button>
          )}
        />
      )}

      <CreateDepartmentDialog
        open={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreated={() => void load()}
      />
    </div>
  );
}
