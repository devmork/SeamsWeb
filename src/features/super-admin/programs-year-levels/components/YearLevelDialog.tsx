import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { errorMessage } from '@/lib/errorMessage';
import { programYearLevelKeys } from '../queryKeys';
import { programYearLevelService } from '../services/programYearLevelService';
import type { YearLevel } from '../types';

interface YearLevelDialogProps {
  open: boolean;
  onClose: () => void;
  /** `null` creates a year level; a year level is edited in place. */
  yearLevel: YearLevel | null;
  /** Pre-fills the sort order for a new year level. */
  nextSortOrder: number;
}

function parseSortOrder(value: string): number | null {
  if (value.trim() === '') return null;
  const parsed = Number(value);
  return Number.isInteger(parsed) ? parsed : null;
}

export default function YearLevelDialog({
  open,
  onClose,
  yearLevel,
  nextSortOrder,
}: YearLevelDialogProps) {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [sortOrder, setSortOrder] = useState('');

  const mutation = useMutation({
    mutationFn: (payload: { name: string; sortOrder: number }) =>
      yearLevel
        ? programYearLevelService.updateYearLevel(yearLevel.yearLevelId, payload)
        : programYearLevelService.createYearLevel(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: programYearLevelKeys.yearLevels });
      void queryClient.invalidateQueries({ queryKey: programYearLevelKeys.activeYearLevels });
      toast.success(yearLevel ? 'Year level updated.' : 'Year level added.');
      onClose();
    },
  });

  useEffect(() => {
    if (open) {
      setName(yearLevel?.name ?? '');
      setSortOrder(String(yearLevel?.sortOrder ?? nextSortOrder));
      mutation.reset();
    }
  }, [open, yearLevel, nextSortOrder]);

  const parsedSortOrder = parseSortOrder(sortOrder);
  const canSubmit =
    name.trim().length > 0 && parsedSortOrder !== null && !mutation.isPending;

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{yearLevel ? 'Edit year level' : 'Add a year level'}</DialogTitle>
        </DialogHeader>

        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (canSubmit && parsedSortOrder !== null) {
              mutation.mutate({ name: name.trim(), sortOrder: parsedSortOrder });
            }
          }}
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="year-level-name">Name</Label>
            <Input
              id="year-level-name"
              value={name}
              maxLength={100}
              onChange={(e) => {
                setName(e.target.value);
                if (mutation.error) mutation.reset();
              }}
              placeholder="e.g. 1st Year"
              aria-invalid={mutation.error ? true : undefined}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="year-level-sort-order">Sort order</Label>
            <Input
              id="year-level-sort-order"
              type="number"
              step={1}
              value={sortOrder}
              onChange={(e) => {
                setSortOrder(e.target.value);
                if (mutation.error) mutation.reset();
              }}
              aria-invalid={sortOrder !== '' && parsedSortOrder === null ? true : undefined}
            />
            <p className="text-xs text-muted-foreground">
              Lower numbers appear first in dropdowns.
            </p>
          </div>

          {mutation.error && (
            <p className="text-sm text-destructive">
              {errorMessage(mutation.error, 'Could not save the year level.')}
            </p>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={mutation.isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={!canSubmit}>
              {mutation.isPending
                ? 'Saving…'
                : yearLevel
                  ? 'Save changes'
                  : 'Add year level'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
