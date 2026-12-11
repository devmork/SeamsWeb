import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@tanstack/react-query';
import { Link, useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';
import { CheckCircle2, Eye, EyeOff, Mail } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field';
import AuthLayout from '@/shared/layouts/AuthLayout';
import { ROLE_HOME } from '../guards';
import { logIn } from '@/features/auth/services/AuthService';
import { authResponseToUser } from '@/features/auth/types';
import { useAuthStore } from '@/features/auth/Stores/AuthStore';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Spinner } from '@/components/ui/spinner';

const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required'),
  password: z.string().trim().min(1, 'Password is required'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginForm() {
  const navigate = useNavigate();
  const setUser = useAuthStore((s) => s.setUser);
  const [showPassword, setShowPassword] = useState(false);
  const [pendingRole, setPendingRole] = useState<keyof typeof ROLE_HOME | null>(
    null,
  );
  const [signInProgress, setSignInProgress] = useState(0);

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const loginMutation = useMutation({
    mutationFn: (data: LoginFormValues) => logIn(data),
    onSuccess: (response) => {
      const user = authResponseToUser(response);
      if (!user) {
        useAuthStore.getState().clearAuth();
        toast.error('Your account has an invalid role. Please contact an administrator.');
        return;
      }
      setUser(user);

      // Hold on the branded sign-in progress (Variant C), then navigate.
      setPendingRole(user.role);
    },
    onError: () => {
      toast.error('Invalid email or password. Please try again.');
    },
  });

  useEffect(() => {
    if (!pendingRole) return;
    const id = window.setInterval(() => {
      setSignInProgress((p) => {
        const next = p + (100 - p) * 0.08 + 1.2;
        return next >= 100 ? 100 : next;
      });
    }, 30);
    return () => window.clearInterval(id);
  }, [pendingRole]);

  useEffect(() => {
    if (!pendingRole || signInProgress < 100) return;
    const t = window.setTimeout(() => {
      navigate({ to: ROLE_HOME[pendingRole] });
    }, 300);
    return () => window.clearTimeout(t);
  }, [pendingRole, signInProgress, navigate]);

  const onSubmit = (values: LoginFormValues) => {
    loginMutation.mutate(values);
  };

  const footer = (
    <p className="text-center text-sm text-muted-foreground">
      Don&apos;t have an account?{' '}
      <Link
        to="/signup"
        className="font-medium text-foreground underline-offset-4 hover:underline"
      >
        Create account
      </Link>
    </p>
  );

  const content = (
    <>
      <div className="flex flex-col gap-1 text-center">
        <h1 className="text-[22px] font-semibold leading-[1.3] tracking-[-0.3px]">Welcome back!</h1>
        <p className="text-sm leading-normal text-foreground/70">
          Log in to your Seams account
        </p>
      </div>

      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="flex flex-col gap-6"
      >
        <FieldGroup className="gap-6">
          {/* Email Field */}
          <Field data-invalid={!!form.formState.errors.email}>
            <FieldLabel htmlFor="email">Email</FieldLabel>
            <Controller
              name="email"
              control={form.control}
              render={({ field }) => (
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="email@dmc.edu.ph"
                    className="bg-background pl-9"
                    aria-invalid={!!form.formState.errors.email}
                    {...field}
                  />
                </div>
              )}
            />
            <FieldError errors={[form.formState.errors.email]} />
          </Field>

          {/* Password Field */}
          <Field data-invalid={!!form.formState.errors.password}>
            <FieldLabel htmlFor="password">Password</FieldLabel>
            <Controller
              name="password"
              control={form.control}
              render={({ field }) => (
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    className="bg-background pr-9"
                    aria-invalid={!!form.formState.errors.password}
                    {...field}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={
                      showPassword ? 'Hide password' : 'Show password'
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                  >
                    {showPassword ? (
                      <EyeOff className="size-4" />
                    ) : (
                      <Eye className="size-4" />
                    )}
                  </button>
                </div>
              )}
            />
            <FieldError errors={[form.formState.errors.password]} />
          </Field>

          <Field>
            <Button
              type="submit"
              disabled={loginMutation.isPending}
              className="rounded-xs"
            >
              {loginMutation.isPending ? 'Logging in...' : 'Log in'}
            </Button>
          </Field>
        </FieldGroup>
      </form>
    </>
  );

  if (pendingRole) {
    const status =
      signInProgress < 45
        ? 'Signing you in'
        : signInProgress < 100
          ? 'Loading your workspace'
          : 'Welcome back';
    return (
      <AuthLayout>
        <div className="flex flex-col gap-3 py-6" aria-live="polite">
          <div className="flex items-center gap-2.5">
            {signInProgress >= 100 ? (
              <CheckCircle2 className="size-4 text-emerald-600" aria-hidden />
            ) : (
              <Spinner className="text-primary" />
            )}
            <p className="text-sm font-medium text-foreground">{status}</p>
            <span className="ml-auto text-xs font-medium tabular-nums text-muted-foreground">
              {Math.round(signInProgress)}%
            </span>
          </div>
          <Progress value={signInProgress} aria-label="Signing in" />
        </div>
      </AuthLayout>
    );
  }

  return <AuthLayout footer={footer}>{content}</AuthLayout>;
}
