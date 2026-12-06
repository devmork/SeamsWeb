import { useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { acceptInvitation } from '../services/AuthService';

interface AcceptInvitationProps {
  token: string;
}

export default function AcceptInvitation({ token }: AcceptInvitationProps) {
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    setError('');
    try {
      await acceptInvitation(token, password);
      toast.success('Invitation accepted. Log in with your new password.');
      void navigate({ to: '/login' });
    } catch {
      setError('This invitation is invalid, expired, or already used.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!token) {
    return (
      <div className="mx-auto w-full max-w-sm">
        <h1 className="type-heading-2 text-ink">Invitation link is incomplete</h1>
        <p className="mt-2 text-sm text-ink-muted">
          Open the link from your invitation email again, or ask the CEO to re-send
          it.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-sm">
      <h1 className="type-heading-2 text-ink">Set your password</h1>
      <p className="mt-2 mb-6 text-sm text-ink-muted">
        You were invited to administer a school on Seams. Choose a password to
        activate your account.
      </p>

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="invite-password">Password</Label>
          <Input
            id="invite-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 8 characters"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="invite-confirm">Confirm password</Label>
          <Input
            id="invite-confirm"
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </div>

        {error && <p className="text-sm text-destructive">{error}</p>}

        <Button
          className="w-full"
          onClick={() => void handleSubmit()}
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Activating…' : 'Activate account'}
        </Button>
      </div>
    </div>
  );
}
