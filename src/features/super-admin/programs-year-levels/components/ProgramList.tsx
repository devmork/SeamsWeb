import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { GraduationCap, Pencil, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ResponsiveTable } from '@/shared/components/ResponsiveTable';
import { errorMessage } from '@/lib/errorMessage';
import { programYearLevelKeys } from '../queryKeys';
import { programYearLevelService } from '../services/programYearLevelService';
import type { AcademicProgram } from '../types';
import ProgramDialog from './ProgramDialog';

export default function ProgramList() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<AcademicProgram | null>(null);

  const { data: programs, isPending, isError } = useQuery({
    queryKey: programYearLevelKeys.programs,
    queryFn: () => programYearLevelService.getPrograms(),
  });

  const statusMutation = useMutation({
    mutationFn: ({ program, isActive }: { program: AcademicProgram; isActive: boolean }) =>
      programYearLevelService.setProgramStatus(program.programId, isActive),
    onSuccess: (_, { program, isActive }) => {
      void queryClient.invalidateQueries({ queryKey: programYearLevelKeys.programs });
      void queryClient.invalidateQueries({ queryKey: programYearLevelKeys.activePrograms });
      toast.success(`${program.name} is now ${isActive ? 'active' : 'deactivated'}.`);
    },
    onError: (error) => {
      toast.error(errorMessage(error, 'Could not update the program.'));
    },
  });

  const openCreate = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const openRename = (program: AcademicProgram) => {
    setEditing(program);
    setDialogOpen(true);
  };

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-base font-semibold text-foreground">Programs</h2>
        <Button onClick={openCreate}>
          <Plus className="size-4" />
          Add program
        </Button>
      </div>

      {isPending ? (
        <Card>
          <CardContent className="flex flex-col gap-3 p-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-8 w-full" />
            ))}
          </CardContent>
        </Card>
      ) : isError ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 px-6 py-12 text-center">
            <p className="text-sm text-muted-foreground">
              Failed to load programs. Please try again.
            </p>
          </CardContent>
        </Card>
      ) : programs.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 px-6 py-12 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <GraduationCap className="size-5" />
            </div>
            <p className="text-base font-semibold text-foreground">No programs yet</p>
            <p className="text-sm text-muted-foreground">
              Add a program so students and applicants can be assigned to it.
            </p>
          </CardContent>
        </Card>
      ) : (
        <ResponsiveTable
          ariaLabel="Programs"
          items={programs}
          rowKey={(program) => program.programId}
          minWidth="520px"
          columns={[
            {
              id: 'name',
              header: 'Name',
              primary: true,
              cell: (program) => (
                <span className="font-medium text-foreground">
                  {program.name}
                </span>
              ),
            },
            {
              id: 'status',
              header: 'Status',
              cell: (program) => (
                <Badge
                  variant={program.isDeactivated ? 'secondary' : 'success'}>
                  {program.isDeactivated ? 'Deactivated' : 'Active'}
                </Badge>
              ),
            },
          ]}
          actions={(program) => {
            const isPendingRow =
              statusMutation.isPending &&
              statusMutation.variables?.program.programId ===
                program.programId;
            return (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openRename(program)}>
                  <Pencil className="size-3.5" />
                  Rename
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={isPendingRow}
                  onClick={() =>
                    statusMutation.mutate({
                      program,
                      isActive: program.isDeactivated,
                    })
                  }>
                  {program.isDeactivated ? 'Reactivate' : 'Deactivate'}
                </Button>
              </>
            );
          }}
        />
      )}

      <ProgramDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        program={editing}
      />
    </section>
  );
}
