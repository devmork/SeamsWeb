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
import { errorMessage } from '@/lib/errorMessage';
import { officerService } from '../services/officerService';

interface CreateOfficerDialogProps {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}

export default function CreateOfficerDialog({
  open,
  onClose,
  onCreated,
}: CreateOfficerDialogProps) {
  const [email, setEmail] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setEmail('');
      setError('');
    }
  }, [open]);

  const handleSubmit = async () => {
    if (!email.trim() || isSaving) return;
    setIsSaving(true);
    setError('');
    try {
      await officerService.inviteOfficer(email.trim());
      toast.success('Officer invited; the temporary password was emailed.');
      setEmail('');
      onCreated();
      onClose();
    } catch (err) {
      // Surface the API's refusal (e.g. email already registered) in the
      // dialog instead of a generic failure.
      setError(
        errorMessage(
          err,
          'Could not invite the officer. Please try again.',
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
          <DialogTitle>Invite officer</DialogTitle>
          <DialogDescription>
            Invites a new officer account in your department — the email must
            not already belong to an account. Officers display the session
            QR and watch the scan feed.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="officer-email">Email</Label>
          <Input
            id="officer-email"
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (error) setError('');
            }}
            placeholder="officer@example.com"
            aria-invalid={error ? true : undefined}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && email.trim() && !isSaving) {
                void handleSubmit();
              }
            }}
          />
          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button onClick={() => void handleSubmit()} disabled={!email.trim() || isSaving}>
            {isSaving ? 'Inviting…' : 'Invite officer'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
