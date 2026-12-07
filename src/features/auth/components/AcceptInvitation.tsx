import { useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { isAxiosError } from 'axios';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { acceptInvitation } from '../services/AuthService';

// Mirrors the ASP.NET Identity password policy in the API (Program.cs).
const PASSWORD_HINT =
  'At least 8 characters with uppercase, lowercase, a number, and a symbol.';

function getPasswordError(pw: string): string | null {
  if (pw.length < 8) return 'Password must be at least 8 characters.';
  if (!/[a-z]/.test(pw)) return 'Password needs a lowercase letter.';
  if (!/[A-Z]/.test(pw)) return 'Password needs an uppercase letter.';
  if (!/\d/.test(pw)) return 'Password needs a number.';
  if (!/[^A-Za-z0-9]/.test(pw)) return 'Password needs a symbol.';
  return null;
}

/** Pull the most specific message out of the backend's error body, if present. */
function getServerMessage(err: unknown): string | null {
  if (!isAxiosError(err)) return null;
  const data: unknown = err.response?.data;
  if (!data || typeof data !== 'object') return null;
  const body = data as { Error?: unknown; errors?: Record<string, unknown> };
  if (typeof body.Error === 'string' && body.Error) return body.Error;
  if (body.errors) {
    const first = Object.values(body.errors)
      .flat()
      .find((m): m is string => typeof m === 'string');
    if (first) return first;
  }
  return null;
}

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
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    const passwordError = getPasswordError(password);
    if (passwordError) {
      setError(passwordError);
      return;
    }

    setIsSubmitting(true);
    setError('');
    try {
      await acceptInvitation(token, password);
      toast.success('Invitation accepted. Log in with your new password.');
      void navigate({ to: '/login' });
    } catch (err) {
      setError(
        getServerMessage(err) ??
          (isAxiosError(err) && !err.response
            ? 'Could not reach the server. Check your connection and try again.'
            : 'This invitation is invalid, expired, or already used.'),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!token) {
    return (
      <div className="mx-auto w-full max-w-sm">
        <h1 className="text-[28px] font-semibold leading-[1.2] tracking-[-0.5px] text-foreground">Invitation link is incomplete</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Open the link from your invitation email again, or ask the CEO to re-send
          it.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-sm">
      <h1 className="text-[28px] font-semibold leading-[1.2] tracking-[-0.5px] text-foreground">Set your password</h1>
      <p className="mt-2 mb-6 text-sm text-muted-foreground">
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
          <p className="text-xs text-muted-foreground">{PASSWORD_HINT}</p>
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
