import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@tanstack/react-query';
import { Link, useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';
import { Eye, EyeOff, Mail } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field';
import AuthLayout from '@/shared/layouts/AuthLayout';
import { logIn } from '@/features/auth/services/AuthService';
import { useAuthStore } from '@/features/auth/Stores/AuthStore';
import { normalizeRole, type AuthResponse, type User } from '@/features/auth/types';
import { Input } from '@/components/ui/input';

const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required'),
  password: z.string().trim().min(1, 'Password is required'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

function toUser(response: AuthResponse): User {
  return {
    id: response.userId,
    name: response.email.split('@')[0],
    email: response.email,
    role: normalizeRole(response.role),
    avatar: null,
  };
}

export default function LoginForm() {
  const navigate = useNavigate();
  const setUser = useAuthStore((s) => s.setUser);
  const [showPassword, setShowPassword] = useState(false);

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
      const user = toUser(response);
      setUser(user);

      const role = user.role;
      if (role === 'ceo') {
        navigate({ to: '/ceo/users' });
      } else if (role === 'headmaster') {
        navigate({ to: '/school-admin/students' });
      } else if (role === 'president') {
        navigate({ to: '/department-admin/events' });
      } else if (role === 'officer') {
        navigate({ to: '/officer/dashboard' });
      } else if (role === 'school_admin') {
        navigate({ to: '/school-admin/students' });
      } else if (role === 'department_admin') {
        navigate({ to: '/department-admin/events' });
      } else {
        navigate({ to: '/student/dashboard' });
      }
    },
    onError: () => {
      toast.error('Invalid email or password. Please try again.');
    },
  });

  const onSubmit = (values: LoginFormValues) => {
    loginMutation.mutate(values);
  };

  return (
    <AuthLayout
      footer={
        <p className="text-center text-sm text-muted-foreground">
          Don&apos;t have an account?{' '}
          <Link
            to="/signup"
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            Create account
          </Link>
        </p>
      }
    >
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="flex flex-col gap-6"
      >
        <FieldGroup>
          <div className="flex flex-col items-center gap-1 text-center">
            <h1 className="type-heading-2">Welcome</h1>
            <p className="text-sm text-balance text-muted-foreground">
              Login to your account to continue
            </p>
          </div>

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
            <Button type="submit" disabled={loginMutation.isPending}>
              {loginMutation.isPending ? 'Logging in...' : 'Log in'}
            </Button>
          </Field>
        </FieldGroup>
      </form>
    </AuthLayout>
  );
}
