import { useEffect, useState } from 'react';
import {
  CalendarDays,
  Copy,
  GraduationCap,
  Loader2,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import type { StudentProfile } from '../profile.type';
import profileService from '../services/ProfileService';

function getFullName(profile: StudentProfile) {
  return [
    profile.firstName,
    profile.middleName,
    profile.lastName,
    profile.suffix,
  ]
    .filter(Boolean)
    .join(' ');
}

function getInitials(profile: StudentProfile) {
  return [profile.firstName?.[0], profile.lastName?.[0]]
    .filter(Boolean)
    .join('')
    .toUpperCase();
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3 flex items-center gap-1.5">
      <span className="w-1 h-3.5 bg-muted-foreground/50 rounded-full" />
      {children}
    </h4>
  );
}

function TextField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-medium tracking-wide text-muted-foreground/60 uppercase mb-1">
        {label}
      </p>
      <p className="text-sm font-semibold text-foreground break-words">
        {children}
      </p>
    </div>
  );
}

function CopyIdButton({ onCopy }: { onCopy: () => void }) {
  return (
    <button
      onClick={onCopy}
      className="-mr-1 rounded-lg p-2 text-muted-foreground/60 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      aria-label="Copy student ID"
    >
      <Copy size={14} />
    </button>
  );
}

function StudentProfileContent({
  profile,
  onCopy,
}: {
  profile: StudentProfile;
  onCopy: () => void;
}) {
  const chipClass =
    'inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-3 py-1 text-xs font-medium text-foreground';

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-foreground">
          Hi,{' '}
          <span className="text-primary uppercase">{profile.firstName}</span>!
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Here&apos;s your student profile in Seams.
        </p>
      </div>

      <div className="flex flex-col gap-5 rounded-xl border border-border bg-popover p-6 sm:flex-row">
        <div className="size-24 shrink-0 rounded-2xl border-2 border-border bg-muted flex items-center justify-center text-3xl font-bold text-muted-foreground/70">
          {getInitials(profile)}
        </div>
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">
            ID {profile.schoolStudentId}
          </p>
          <h2 className="mt-1 text-2xl font-extrabold uppercase text-foreground">
            {getFullName(profile)}
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            <span className={chipClass}>
              <GraduationCap
                size={13}
                className="text-muted-foreground shrink-0"
              />
              {profile.course}
            </span>
            <span className={chipClass}>
              <CalendarDays
                size={13}
                className="text-muted-foreground shrink-0"
              />
              {profile.yearLevel}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              Verified student
            </span>
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-xl border border-border bg-popover p-6">
          <SectionTitle>Personal Information</SectionTitle>
          <div className="space-y-4">
            <TextField label="Full Name">
              {[profile.firstName, profile.middleName]
                .filter(Boolean)
                .join(' ')}
            </TextField>
            <div className="grid grid-cols-2 gap-4">
              <TextField label="Last Name">{profile.lastName}</TextField>
              <TextField label="Suffix">
                {profile.suffix || 'N/A'}
              </TextField>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-border bg-popover p-6">
          <SectionTitle>Contact &amp; Identification</SectionTitle>
          <div className="space-y-4">
            <TextField label="Email Address">{profile.email}</TextField>
            <TextField label="Student ID">
              <span className="inline-flex items-center gap-1">
                {profile.schoolStudentId}
                <CopyIdButton onCopy={onCopy} />
              </span>
            </TextField>
          </div>
        </section>
      </div>
    </div>
  );
}

export default function MyProfile() {
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadProfile();
  }, []);

  const fetchProfile = async () => {
    const data = await profileService.getMyProfile();
    setProfile(data);
  };

  const loadProfile = async () => {
    setIsLoading(true);
    setError(null);
    try {
      await fetchProfile();
    } catch {
      setError('Failed to load your profile. Please try again.');
      toast.error('Failed to load your profile.');
    } finally {
      setIsLoading(false);
    }
  };

  const copyStudentId = () => {
    if (!profile?.schoolStudentId) return;
    navigator.clipboard.writeText(profile.schoolStudentId);
    toast.success('Student ID copied to clipboard');
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <Loader2 size={28} className="text-muted-foreground/60 animate-spin mb-3" />
        <p className="text-sm text-muted-foreground">Loading your profile…</p>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <p className="text-sm text-destructive mb-3">
          {error ?? 'Profile unavailable.'}
        </p>
        <Button variant="outline" size="sm" onClick={loadProfile}>
          Try again
        </Button>
      </div>
    );
  }

  return (
    <div className="flex-1 min-w-0">
      <StudentProfileContent profile={profile} onCopy={copyStudentId} />
    </div>
  );
}
