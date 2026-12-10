import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from '@tanstack/react-router';
import AuthLayout from '@/shared/layouts/AuthLayout';
import type {
  PersonalInfoData,
  SchoolInfoData,
  SignupData,
} from '@/features/auth/types';
import { signUp } from '@/features/auth/services/AuthService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import {
  ArrowLeft,
  ArrowRight,
  Mail,
  GraduationCap,
  BarChart3,
  X, // ✅ added for the close button
} from 'lucide-react';
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { checkApplicationAvailability } from '@/shared/domain/applicants';
import {
  activeProgramsQuery,
  activeYearLevelsQuery,
} from '@/features/super-admin/programs-year-levels';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

const STEP_LABELS = ['Personal', 'School', 'Review'];

const STUDENT_ID_PATTERN = /^\d{4}-\d{4}$/;
// Any email domain may apply; the backend checks availability and OTPs.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type FormAlert = {
  title: string;
  description: string;
  variant: 'default' | 'destructive';
} | null;

function ProgressBar({ current }: { current: number }) {
  return (
    <div className="mx-auto mb-1 flex w-2/3 gap-1">
      {STEP_LABELS.map((_, i) => (
        <div
          key={i}
          className={`h-1.5 flex-1 rounded-full ${
            i < current
              ? 'bg-primary'
              : i === current
                ? 'bg-foreground'
                : 'bg-muted'
          }`}
        />
      ))}
    </div>
  );
}

// PERSONAL INFO STEP

function PersonalInfoStep({
  data,
  onNext,
}: {
  data: PersonalInfoData;
  onNext: (data: PersonalInfoData) => void;
}) {
  const [form, setForm] = useState<PersonalInfoData>(data);
  const [submitted, setSubmitted] = useState(false);

  const setUpper =
    (field: keyof PersonalInfoData) =>
    (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((prev) => ({
        ...prev,
        [field]: e.target.value.toUpperCase(),
      }));

  const setRaw =
    (field: keyof PersonalInfoData) =>
    (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((prev) => ({
        ...prev,
        [field]: e.target.value,
      }));

  const errors = {
    firstName: !form.firstName.trim() ? 'First name is required.' : '',
    lastName: !form.lastName.trim() ? 'Last name is required.' : '',
    email: !form.email.trim()
      ? 'Email is required.'
      : !EMAIL_PATTERN.test(form.email.trim())
        ? 'Email must be a valid email address.'
        : '',
  };

  const showError = (field: keyof typeof errors) => submitted && errors[field];

  const handleNext = () => {
    setSubmitted(true);
    if (Object.values(errors).some(Boolean)) return;
    onNext(form);
  };

  return (
    <FieldGroup>
      <div className="mb-4 text-center">
        <h1 className="text-[28px] font-semibold leading-[1.2] tracking-[-0.5px]">Create an account</h1>
        <p className="text-sm text-muted-foreground">
          Fill out the fields to get started.
        </p>
      </div>

      <Field data-invalid={showError('firstName') ? true : undefined}>
        <FieldLabel htmlFor="firstName">
          First name{' '}
          {submitted && errors.firstName && (
            <span className="text-destructive">*</span>
          )}
        </FieldLabel>
        <Input
          id="firstName"
          value={form.firstName}
          onChange={setUpper('firstName')}
          placeholder="Maria"
          aria-invalid={showError('firstName') ? true : undefined}
          required
        />
        {showError('firstName') && (
          <FieldDescription className="text-destructive">
            {errors.firstName}
          </FieldDescription>
        )}
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field>
          <FieldLabel htmlFor="middleName">Middle Name</FieldLabel>
          <Input
            id="middleName"
            value={form.middleName}
            onChange={setUpper('middleName')}
            placeholder="M"
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="suffix">Suffix(optional)</FieldLabel>
          <Select
            value={form.suffix}
            onValueChange={(v) => setForm((p) => ({ ...p, suffix: v ?? '' }))}
          >
            <SelectTrigger id="suffix" className="w-full">
              <SelectValue placeholder="Select" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">None</SelectItem>
              <SelectItem value="Jr.">Jr.</SelectItem>
              <SelectItem value="Sr.">Sr.</SelectItem>
              <SelectItem value="II">II</SelectItem>
              <SelectItem value="III">III</SelectItem>
              <SelectItem value="IV">IV</SelectItem>
              <SelectItem value="V">V</SelectItem>
            </SelectContent>
          </Select>
        </Field>
      </div>

      <Field data-invalid={showError('lastName') ? true : undefined}>
        <FieldLabel htmlFor="lastName">
          Last Name{' '}
          {submitted && errors.lastName && (
            <span className="text-destructive">*</span>
          )}
        </FieldLabel>
        <Input
          id="lastName"
          value={form.lastName}
          onChange={setUpper('lastName')}
          placeholder="Clara"
          aria-invalid={showError('lastName') ? true : undefined}
          required
        />
        {showError('lastName') && (
          <FieldDescription className="text-destructive">
            {errors.lastName}
          </FieldDescription>
        )}
      </Field>

      <Field data-invalid={showError('email') ? true : undefined}>
        <FieldLabel htmlFor="email">
          Email{' '}
          {submitted && errors.email && (
            <span className="text-destructive">*</span>
          )}
        </FieldLabel>
        <Input
          id="email"
          type="email"
          value={form.email}
          onChange={setRaw('email')}
          placeholder="you@example.com"
          aria-invalid={showError('email') ? true : undefined}
          required
        />
        {showError('email') && (
          <FieldDescription className="text-destructive">
            {errors.email}
          </FieldDescription>
        )}
      </Field>

      <ProgressBar current={0} />

      <Button type="button" className="w-full rounded-xs" onClick={handleNext}>
        NEXT <ArrowRight className="ml-1 size-4" />
      </Button>
    </FieldGroup>
  );
}

// SCHOOL INFO STEP

function SchoolInfoStep({
  data,
  onNext,
  onBack,
}: {
  data: SchoolInfoData;
  onNext: (data: SchoolInfoData) => void;
  onBack: () => void;
}) {
  const [form, setForm] = useState<SchoolInfoData>(data);
  const [submitted, setSubmitted] = useState(false);
  const { data: programs = [] } = useQuery(activeProgramsQuery);
  const { data: yearLevels = [] } = useQuery(activeYearLevelsQuery);

  const errors = {
    studentId: !form.studentId.trim()
      ? 'Student ID is required.'
      : !STUDENT_ID_PATTERN.test(form.studentId.trim())
        ? 'Student ID must follow the format 0000-0000.'
        : '',
    programId: !form.programId ? 'Course is required.' : '',
    yearLevelId: !form.yearLevelId ? 'Year level is required.' : '',
  };

  const showError = (field: keyof typeof errors) => submitted && errors[field];

  const handleStudentIdChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, 8);
    const formatted =
      digits.length > 4 ? `${digits.slice(0, 4)}-${digits.slice(4)}` : digits;
    setForm((p) => ({ ...p, studentId: formatted }));
  };

  const handleNext = () => {
    setSubmitted(true);
    if (Object.values(errors).some(Boolean)) return;
    onNext(form);
  };

  return (
    <FieldGroup>
      <div className="mb-4 text-center">
        <h1 className="text-[28px] font-semibold leading-[1.2] tracking-[-0.5px]">Create an account</h1>
        <p className="text-sm text-muted-foreground">
          Fill out the fields to get started.
        </p>
      </div>

      <Field data-invalid={showError('studentId') ? true : undefined}>
        <FieldLabel htmlFor="studentId">
          Student ID{' '}
          {submitted && errors.studentId && (
            <span className="text-destructive">*</span>
          )}
        </FieldLabel>
        <Input
          id="studentId"
          value={form.studentId}
          onChange={handleStudentIdChange}
          placeholder="2023-0444"
          inputMode="numeric"
          maxLength={9}
          aria-invalid={showError('studentId') ? true : undefined}
          required
        />
        {showError('studentId') && (
          <FieldDescription className="text-destructive">
            {errors.studentId}
          </FieldDescription>
        )}
      </Field>

      <Field data-invalid={showError('programId') ? true : undefined}>
        <FieldLabel htmlFor="programId">
          Course{' '}
          {submitted && errors.programId && (
            <span className="text-destructive">*</span>
          )}
        </FieldLabel>
        <Select
          value={form.programId}
          onValueChange={(v) => setForm((p) => ({ ...p, programId: v ?? '' }))}
        >
          <SelectTrigger
            id="programId"
            className="w-full"
            aria-invalid={showError('programId') ? true : undefined}
          >
            <SelectValue placeholder="Select" />
          </SelectTrigger>
          <SelectContent>
            {programs.map((program) => (
              <SelectItem key={program.programId} value={String(program.programId)}>
                {program.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {showError('programId') && (
          <FieldDescription className="text-destructive">
            {errors.programId}
          </FieldDescription>
        )}
      </Field>

      <Field data-invalid={showError('yearLevelId') ? true : undefined}>
        <FieldLabel htmlFor="yearLevelId">
          Year level{' '}
          {submitted && errors.yearLevelId && (
            <span className="text-destructive">*</span>
          )}
        </FieldLabel>
        <Select
          value={form.yearLevelId}
          onValueChange={(v) => setForm((p) => ({ ...p, yearLevelId: v ?? '' }))}
        >
          <SelectTrigger
            id="yearLevelId"
            className="w-full"
            aria-invalid={showError('yearLevelId') ? true : undefined}
          >
            <SelectValue placeholder="Select" />
          </SelectTrigger>
          <SelectContent>
            {yearLevels.map((yearLevel) => (
              <SelectItem key={yearLevel.yearLevelId} value={String(yearLevel.yearLevelId)}>
                {yearLevel.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {showError('yearLevelId') && (
          <FieldDescription className="text-destructive">
            {errors.yearLevelId}
          </FieldDescription>
        )}
      </Field>

      <ProgressBar current={1} />

      <div className="flex gap-2 pt-2">
        <Button
          type="button"
          variant="outline"
          className="flex-1 rounded-xs"
          onClick={onBack}
        >
          <ArrowLeft className="mr-1 size-4" /> BACK
        </Button>
        <Button type="button" className="flex-1 rounded-xs" onClick={handleNext}>
          NEXT <ArrowRight className="ml-1 size-4" />
        </Button>
      </div>
    </FieldGroup>
  );
}

// REVIEW STEP

function ReviewStep({
  personal,
  school,
  onBack,
  onConfirm,
  isSubmitting,
}: {
  personal: PersonalInfoData;
  school: SchoolInfoData;
  onBack: () => void;
  onConfirm: () => void;
  isSubmitting: boolean;
}) {
  const [certified, setCertified] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const { data: programs = [] } = useQuery(activeProgramsQuery);
  const { data: yearLevels = [] } = useQuery(activeYearLevelsQuery);

  const programName =
    programs.find((p) => String(p.programId) === school.programId)?.name ?? '';
  const yearLabel =
    yearLevels.find((y) => String(y.yearLevelId) === school.yearLevelId)?.name ??
    '';

  const fullName = [
    personal.firstName,
    personal.middleName,
    personal.lastName,
    personal.suffix,
  ]
    .filter(Boolean)
    .join(' ');

  const handleConfirm = () => {
    setSubmitted(true);
    if (!certified) return;
    onConfirm();
  };

  return (
    <FieldGroup>
      <div className="mb-4 text-center">
        <h1 className="text-[28px] font-semibold leading-[1.2] tracking-[-0.5px]">Create an account</h1>
        <p className="text-sm text-muted-foreground">
          Fill out the fields to get started.
        </p>
      </div>

      <div className="overflow-hidden rounded-2xl border bg-card">
        <div className="border-b bg-muted/40 px-5 py-4 text-center">
          <p className="text-sm font-bold uppercase tracking-wide">
            {fullName}
          </p>
          <p className="text-xs text-muted-foreground">{school.studentId}</p>
        </div>

        <div className="space-y-3 px-5 py-4">
          <div className="flex items-start gap-3 text-sm">
            <Mail className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <span className="break-all">{personal.email}</span>
          </div>

          <div className="flex items-start gap-3 text-sm">
            <GraduationCap className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <span className="font-medium">{programName}</span>
          </div>

          <div className="flex items-start gap-3 text-sm">
            <BarChart3 className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <span className="font-medium uppercase tracking-wide">
              {yearLabel}
            </span>
          </div>
        </div>

        <label
          className={`flex cursor-pointer items-start gap-3 border-t bg-muted/40 px-5 py-4 text-sm ${
            submitted && !certified ? 'text-destructive' : ''
          }`}
        >
          <Checkbox
            checked={certified}
            onCheckedChange={(v) => setCertified(!!v)}
            className="mt-0.5"
          />
          <span
            className={submitted && !certified ? '' : 'text-muted-foreground'}
          >
            I certify that these academic records match my collegiate
            enrollment.{' '}
            {submitted && !certified && (
              <span className="text-destructive">*</span>
            )}
          </span>
        </label>
      </div>

      <ProgressBar current={2} />

      <div className="flex gap-2 pt-2">
        <Button
          type="button"
          variant="outline"
          className="flex-1 rounded-xs"
          onClick={onBack}
          disabled={isSubmitting}
        >
          <ArrowLeft className="mr-1 size-4" /> BACK
        </Button>
        <Button
          type="button"
          className="flex-1 rounded-xs"
          onClick={handleConfirm}
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Submitting...' : 'CONFIRM'}{' '}
          <ArrowRight className="ml-1 size-4" />
        </Button>
      </div>
    </FieldGroup>
  );
}

// SIGN UP FORM

export default function SignupForm() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [alertOpen, setAlertOpen] = useState(false);
  const [alert, setAlert] = useState<FormAlert>(null);

  const [personal, setPersonal] = useState<PersonalInfoData>({
    firstName: '',
    middleName: '',
    lastName: '',
    suffix: '',
    email: '',
  });
  const [school, setSchool] = useState<SchoolInfoData>({
    studentId: '',
    yearLevelId: '',
    programId: '',
  });

  const clearAlert = () => {
    setAlertOpen(false);
  };

  const showError = (
    title: string,
    description: string,
    variant: 'default' | 'destructive' = 'destructive',
  ) => {
    setAlert({ title, description, variant });
    setAlertOpen(true);
  };

  const handleConfirm = async () => {
    setIsSubmitting(true);
    clearAlert();
    try {
      const availability = await checkApplicationAvailability(
        personal.email.toLowerCase(),
        school.studentId,
      );

      if (!availability.isAvailable) {
        if (availability.emailRegistered) {
          showError(
            'Oops!',
            'This email address is already registered. Go back and log in instead.',
          );
        } else if (availability.emailPending) {
          showError(
            'Oops!',
            'This email already has an application pending review or verification.',
          );
        } else if (availability.schoolStudentIdTaken) {
          showError(
            'Oops!',
            'This Student ID is already registered or pending review. Go back and correct it.',
          );
        }
        return;
      }

      const payload: SignupData = {
        firstName: personal.firstName,
        middleName: personal.middleName || undefined,
        lastName: personal.lastName,
        suffix:
          personal.suffix === 'none' ? undefined : personal.suffix || undefined,
        email: personal.email.toLowerCase(),
        schoolStudentId: school.studentId,
        yearLevelId: Number(school.yearLevelId),
        programId: Number(school.programId),
      };
      await signUp(payload);
      navigate({ to: '/verify', search: { email: personal.email } });
    } catch (error) {
      console.error('Registration failed:', error);
      showError(
        'Oops!',
        'We could not submit your application. Please try again in a moment.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      footer={
        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            Log in
          </Link>
        </p>
      }
    >
      {step === 0 && (
        <PersonalInfoStep
          data={personal}
          onNext={(d) => {
            setPersonal(d);
            clearAlert();
            setStep(1);
          }}
        />
      )}
      {step === 1 && (
        <SchoolInfoStep
          data={school}
          onNext={(d) => {
            setSchool(d);
            clearAlert();
            setStep(2);
          }}
          onBack={() => {
            clearAlert();
            setStep(0);
          }}
        />
      )}
      {step === 2 && (
        <ReviewStep
          personal={personal}
          school={school}
          onBack={() => {
            clearAlert();
            setStep(1);
          }}
          onConfirm={handleConfirm}
          isSubmitting={isSubmitting}
        />
      )}

      {/* ── Styled AlertDialog matching the target design ─────────────── */}
      <AlertDialog open={alertOpen} onOpenChange={setAlertOpen}>
        <AlertDialogContent className="max-w-sm gap-4">
          {/* X close button, top-right */}
          <button
            type="button"
            onClick={clearAlert}
            aria-label="Close"
            className="absolute top-4 right-4 flex size-7 items-center justify-center rounded-full bg-muted text-muted-foreground transition-colors hover:bg-muted/80 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            <X className="size-4" />
          </button>

          {/* Centered title + description */}
          <div className="flex flex-col items-center gap-2 px-4 pt-4 text-center">
            <AlertDialogTitle className="text-[28px] font-semibold leading-[1.2] tracking-[-0.5px]">
              {alert?.title ?? 'Oops!'}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm text-muted-foreground">
              {alert?.description ?? ''}
            </AlertDialogDescription>
          </div>

          {/* Centered action button */}
          <div className="flex justify-center pb-2">
            <AlertDialogAction
              onClick={clearAlert}
              className="min-w-32 rounded-full px-6"
            >
              Try Again
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </AuthLayout>
  );
}
