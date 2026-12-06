import { useState } from 'react';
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

  const handleSubmit = async () => {
    if (!email.trim() || isSaving) return;
    setIsSaving(true);
    try {
      await officerService.createOfficerAccount(email.trim());
      toast.success('Officer account created; the temporary password was emailed.');
      setEmail('');
      onCreated();
      onClose();
    } catch {
      toast.error(
        'Could not create the officer. Check that the email is not already an account.',
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New officer</DialogTitle>
          <DialogDescription>
            Creates an officer account in your department. Officers display the
            session QR and watch the scan feed.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="officer-email">Email</Label>
          <Input
            id="officer-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="officer@dmc.edu.ph"
          />
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button onClick={() => void handleSubmit()} disabled={!email.trim() || isSaving}>
            {isSaving ? 'Creating…' : 'Create officer'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
