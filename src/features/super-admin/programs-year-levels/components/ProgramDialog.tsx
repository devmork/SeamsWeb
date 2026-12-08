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
import type { AcademicProgram } from '../types';

interface ProgramDialogProps {
  open: boolean;
  onClose: () => void;
  /** `null` creates a program; a program renames it. */
  program: AcademicProgram | null;
}

export default function ProgramDialog({ open, onClose, program }: ProgramDialogProps) {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');

  const mutation = useMutation({
    mutationFn: (value: string) =>
      program
        ? programYearLevelService.updateProgram(program.programId, value)
        : programYearLevelService.createProgram(value),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: programYearLevelKeys.programs });
      void queryClient.invalidateQueries({ queryKey: programYearLevelKeys.activePrograms });
      toast.success(program ? 'Program renamed.' : 'Program added.');
      onClose();
    },
  });

  useEffect(() => {
    if (open) {
      setName(program?.name ?? '');
      mutation.reset();
    }
  }, [open, program]);

  const canSubmit = name.trim().length > 0 && !mutation.isPending;

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{program ? 'Rename program' : 'Add a program'}</DialogTitle>
        </DialogHeader>

        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (canSubmit) mutation.mutate(name.trim());
          }}
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="program-name">Name</Label>
            <Input
              id="program-name"
              value={name}
              maxLength={100}
              onChange={(e) => {
                setName(e.target.value);
                if (mutation.error) mutation.reset();
              }}
              placeholder="e.g. Bachelor of Science in Computer Science"
              aria-invalid={mutation.error ? true : undefined}
            />
          </div>

          {mutation.error && (
            <p className="text-sm text-destructive">
              {errorMessage(mutation.error, 'Could not save the program.')}
            </p>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={mutation.isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={!canSubmit}>
              {mutation.isPending ? 'Saving…' : program ? 'Save name' : 'Add program'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
