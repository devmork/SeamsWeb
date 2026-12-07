import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { departmentService } from '../services/departmentService';

interface CreateDepartmentDialogProps {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}

function errorMessage(error: unknown, fallback: string): string {
  if (error && typeof error === 'object' && 'response' in error) {
    const data = (error as { response?: { data?: unknown } }).response?.data;
    if (data && typeof data === 'object') {
      if ('Error' in data && typeof data.Error === 'string' && data.Error) {
        return data.Error;
      }
      // ASP.NET validation problems return a { errors: { field: [msg] } } map.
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

export default function CreateDepartmentDialog({
  open,
  onClose,
  onCreated,
}: CreateDepartmentDialogProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) setError('');
  }, [open]);

  const canSubmit =
    name.trim().length > 0 && adminEmail.trim().length > 0 && !isSaving;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setIsSaving(true);
    setError('');
    try {
      await departmentService.createDepartment({
        name: name.trim(),
        description: description.trim() || undefined,
        adminEmail: adminEmail.trim(),
      });
      toast.success(`Department created; the admin was emailed a password.`);
      setName('');
      setDescription('');
      setAdminEmail('');
      onCreated();
      onClose();
    } catch (err) {
      // Surface the API's refusal (e.g. admin email already registered) in
      // the dialog instead of failing silently behind a generic toast.
      setError(
        errorMessage(
          err,
          'Could not create the department. Check the name and admin email.',
        ),
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create a department</DialogTitle>
          <DialogDescription>
            The department admin is created with it and receives a temporary
            password by email.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="dept-name">Name</Label>
            <Input
              id="dept-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. College of Computer Studies"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="dept-description">Description (optional)</Label>
            <Input
              id="dept-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="dept-admin-email">Department admin email</Label>
            <Input
              id="dept-admin-email"
              type="email"
              value={adminEmail}
              onChange={(e) => {
                setAdminEmail(e.target.value);
                if (error) setError('');
              }}
              placeholder="admin@example.com"
              aria-invalid={error ? true : undefined}
            />
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button onClick={() => void handleSubmit()} disabled={!canSubmit}>
            {isSaving ? 'Creating…' : 'Create department'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
