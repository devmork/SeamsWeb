import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Layers, Pencil, Plus } from 'lucide-react';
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
import { errorMessage } from '@/lib/errorMessage';
import { programYearLevelKeys } from '../queryKeys';
import { programYearLevelService } from '../services/programYearLevelService';
import type { YearLevel } from '../types';
import YearLevelDialog from './YearLevelDialog';

export default function YearLevelList() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<YearLevel | null>(null);

  const { data: yearLevels, isPending, isError } = useQuery({
    queryKey: programYearLevelKeys.yearLevels,
    queryFn: () => programYearLevelService.getYearLevels(),
  });

  const statusMutation = useMutation({
    mutationFn: ({ yearLevel, isActive }: { yearLevel: YearLevel; isActive: boolean }) =>
      programYearLevelService.setYearLevelStatus(yearLevel.yearLevelId, isActive),
    onSuccess: (_, { yearLevel, isActive }) => {
      void queryClient.invalidateQueries({ queryKey: programYearLevelKeys.yearLevels });
      void queryClient.invalidateQueries({ queryKey: programYearLevelKeys.activeYearLevels });
      toast.success(`${yearLevel.name} is now ${isActive ? 'active' : 'deactivated'}.`);
    },
    onError: (error) => {
      toast.error(errorMessage(error, 'Could not update the year level.'));
    },
  });

  const nextSortOrder =
    yearLevels && yearLevels.length > 0
      ? Math.max(...yearLevels.map((y) => y.sortOrder)) + 1
      : 1;

  const openCreate = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const openEdit = (yearLevel: YearLevel) => {
    setEditing(yearLevel);
    setDialogOpen(true);
  };

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-base font-semibold text-foreground">Year levels</h2>
        <Button onClick={openCreate}>
          <Plus className="size-4" />
          Add year level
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
              Failed to load year levels. Please try again.
            </p>
          </CardContent>
        </Card>
      ) : yearLevels.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 px-6 py-12 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Layers className="size-5" />
            </div>
            <p className="text-base font-semibold text-foreground">No year levels yet</p>
            <p className="text-sm text-muted-foreground">
              Add a year level with a sort order to control how dropdowns are listed.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted hover:bg-muted">
                  <TableHead className="pl-6">Sort order</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right pr-6">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {yearLevels.map((yearLevel) => {
                  const isPendingRow =
                    statusMutation.isPending &&
                    statusMutation.variables?.yearLevel.yearLevelId === yearLevel.yearLevelId;
                  return (
                    <TableRow key={yearLevel.yearLevelId}>
                      <TableCell className="pl-6 tabular-nums text-foreground/70">
                        {yearLevel.sortOrder}
                      </TableCell>
                      <TableCell className="font-medium text-foreground">
                        {yearLevel.name}
                      </TableCell>
                      <TableCell>
                        <Badge variant={yearLevel.isDeactivated ? 'secondary' : 'success'}>
                          {yearLevel.isDeactivated ? 'Deactivated' : 'Active'}
                        </Badge>
                      </TableCell>
                      <TableCell className="pr-6">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openEdit(yearLevel)}
                          >
                            <Pencil className="size-3.5" />
                            Edit
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={isPendingRow}
                            onClick={() =>
                              statusMutation.mutate({
                                yearLevel,
                                isActive: yearLevel.isDeactivated,
                              })
                            }
                          >
                            {yearLevel.isDeactivated ? 'Reactivate' : 'Deactivate'}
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

      <YearLevelDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        yearLevel={editing}
        nextSortOrder={nextSortOrder}
      />
    </section>
  );
}
