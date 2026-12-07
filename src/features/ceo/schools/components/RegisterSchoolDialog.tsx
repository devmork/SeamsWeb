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
import { schoolService } from '../services/schoolService';

interface RegisterSchoolDialogProps {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}

export default function RegisterSchoolDialog({
  open,
  onClose,
  onCreated,
}: RegisterSchoolDialogProps) {
  const [name, setName] = useState('');
  const [domains, setDomains] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const parsedDomains = domains
    .split(',')
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean);

  const canSubmit =
    name.trim().length > 0 &&
    parsedDomains.length > 0 &&
    adminEmail.trim().length > 0 &&
    !isSaving;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setIsSaving(true);
    try {
      await schoolService.registerSchool({
        name: name.trim(),
        emailDomains: parsedDomains,
        adminEmail: adminEmail.trim(),
      });
      toast.success(`${name.trim()} registered; the admin invitation was sent.`);
      setName('');
      setDomains('');
      setAdminEmail('');
      onCreated();
      onClose();
    } catch {
      toast.error(
        'Could not register the school. Check that the email domains are not already used.',
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Register a school</DialogTitle>
          <DialogDescription>
            Creates the school with an active subscription and invites its
            admin. Its email domains decide which applicants belong to it.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="school-name">School name</Label>
            <Input
              id="school-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Davao Medical College"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="school-domains">Allowed email domains</Label>
            <Input
              id="school-domains"
              value={domains}
              onChange={(e) => setDomains(e.target.value)}
              placeholder="dmc.edu.ph"
            />
            <p className="text-xs text-muted-foreground">
              Comma-separated. Each domain can belong to only one school.
            </p>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="school-admin-email">School admin email</Label>
            <Input
              id="school-admin-email"
              type="email"
              value={adminEmail}
              onChange={(e) => setAdminEmail(e.target.value)}
              placeholder="admin@dmc.edu.ph"
            />
            <p className="text-xs text-muted-foreground">
              They receive an invitation and set their own password.
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button onClick={() => void handleSubmit()} disabled={!canSubmit}>
            {isSaving ? 'Registering…' : 'Register school'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
