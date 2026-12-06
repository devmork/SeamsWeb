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
import { schoolService } from '../services/schoolService';
import type { ManagedSchool } from '../types';

interface ReinviteAdminDialogProps {
  school: ManagedSchool | null;
  onClose: () => void;
}

export default function ReinviteAdminDialog({
  school,
  onClose,
}: ReinviteAdminDialogProps) {
  const [email, setEmail] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (school) {
      setEmail('');
    }
  }, [school]);

  const handleSubmit = async () => {
    if (!school || !email.trim() || isSaving) return;
    setIsSaving(true);
    try {
      await schoolService.reissueInvitation(school.schoolId, email.trim());
      toast.success(`Invitation for ${school.name} was re-sent.`);
      onClose();
    } catch {
      toast.error(
        'Could not send the invitation. Check that the email is not already an account.',
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={school !== null} onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Re-invite the school admin</DialogTitle>
          <DialogDescription>
            Replaces any outstanding invitation for {school?.name}. The old link
            stops working.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="reinvite-email">Admin email</Label>
          <Input
            id="reinvite-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@dmc.edu.ph"
          />
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button onClick={() => void handleSubmit()} disabled={!email.trim() || isSaving}>
            {isSaving ? 'Sending…' : 'Send invitation'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
