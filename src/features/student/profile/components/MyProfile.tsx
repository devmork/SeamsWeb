/**
 * PROTOTYPE — throwaway on this integration branch, never ship; remove once
 * a variant is chosen and folded into the real profile rendering.
 *
 * Three variants of the student profile on the existing /student/dashboard
 * route, switchable via ?variant=A|B|C and the floating bottom bar:
 *   A — Current card (baseline, full-width with academic right rail)
 *   B — Identity rail + fact list
 *   C — Top band + three definition columns
 * Data fetching above the switcher is the real profile fetch; only the
 * rendering swaps. The switcher renders in dev builds only.
 */
import { useCallback, useEffect, useState } from 'react';
import {
  BadgeCheck,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Copy,
  GraduationCap,
  Loader2,
  Mail,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import type { StudentProfile } from '../profile.type';
import profileService from '../services/ProfileService';

const VARIANTS = [
  { key: 'A', name: 'Current card' },
  { key: 'B', name: 'Identity rail + fact list' },
  { key: 'C', name: 'Top band + three columns' },
] as const;

type VariantKey = (typeof VARIANTS)[number]['key'];

function isVariantKey(value: string | null): value is VariantKey {
  return VARIANTS.some((v) => v.key === value);
}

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

function InfoField({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="rounded-lg bg-muted border border-border px-4 py-3">
      <p className="text-[11px] font-medium tracking-wide text-muted-foreground/60 uppercase mb-1">
        {label}
      </p>
      <p className="text-sm font-medium text-foreground">{value ?? 'N/A'}</p>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3 flex items-center gap-1.5">
      <span className="w-1 h-3.5 bg-muted-foreground/50 rounded-full" />
      {children}
    </h4>
  );
}

function FactRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-border py-3 last:border-b-0">
      <dt className="text-[11px] font-medium tracking-wide text-muted-foreground/60 uppercase shrink-0">
        {label}
      </dt>
      <dd className="text-sm font-medium text-foreground text-right truncate">
        {children}
      </dd>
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

/** Variant A — the shipped layout, kept as the baseline to beat. */
function ProfileVariantA({
  profile,
  onCopy,
}: {
  profile: StudentProfile;
  onCopy: () => void;
}) {
  return (
    <div className="rounded-xl border border-border bg-popover overflow-hidden">
      <div className="h-24 bg-muted" />
      <div className="px-6">
        <div className="flex items-start justify-between -mt-10">
          <div className="flex items-end gap-4">
            <div className="size-20 rounded-2xl bg-primary border-4 border-background shadow-md flex items-center justify-center text-primary-foreground text-2xl font-bold">
              {getInitials(profile)}
            </div>
            <div className="pb-1">
              <h1 className="text-xl font-bold text-foreground">
                {getFullName(profile)}
              </h1>
              <p className="text-sm text-muted-foreground">
                ID: {profile.schoolStudentId}
              </p>
            </div>
          </div>
          <Badge variant="success" className="mt-12 flex items-center gap-1">
            <BadgeCheck size={12} />
            Verified student
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground mt-4">
          Account information is read-only. Contact your administrator if any
          detail needs correction.
        </p>
      </div>

      <div className="grid gap-6 px-6 pb-6 pt-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          <section>
            <SectionTitle>Personal Information</SectionTitle>
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
              <InfoField label="First Name" value={profile.firstName} />
              {profile.middleName && (
                <InfoField label="Middle Name" value={profile.middleName} />
              )}
              <InfoField label="Last Name" value={profile.lastName} />
              {profile.suffix && (
                <InfoField label="Suffix" value={profile.suffix} />
              )}
            </div>
          </section>

          <Separator />

          <section>
            <SectionTitle>Contact &amp; Identification</SectionTitle>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-lg bg-muted border border-border px-4 py-3">
                <p className="text-[11px] font-medium tracking-wide text-muted-foreground/60 uppercase mb-1">
                  Email Address
                </p>
                <span className="text-sm font-medium text-foreground flex items-center gap-1.5 truncate">
                  <Mail size={14} className="text-muted-foreground/60 shrink-0" />
                  {profile.email}
                </span>
              </div>
              <div className="rounded-lg bg-muted border border-border px-4 py-3">
                <p className="text-[11px] font-medium tracking-wide text-muted-foreground/60 uppercase mb-1">
                  Student ID
                </p>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-foreground">
                    {profile.schoolStudentId}
                  </span>
                  <CopyIdButton onCopy={onCopy} />
                </div>
              </div>
            </div>
          </section>
        </div>

        <aside className="min-w-0 lg:border-l lg:border-border lg:pl-6">
          <section>
            <SectionTitle>Academic Information</SectionTitle>
            <div className="grid gap-3">
              <InfoField
                label="Program"
                value={
                  <span className="flex items-center gap-1.5">
                    <GraduationCap size={14} className="text-muted-foreground/60 shrink-0" />
                    {profile.course}
                  </span>
                }
              />
              <InfoField
                label="Year Level"
                value={
                  <span className="flex items-center gap-1.5">
                    <BookOpen size={14} className="text-muted-foreground/60 shrink-0" />
                    {profile.yearLevel}
                  </span>
                }
              />
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}

/** Variant B — identity rail on the left, one fact-list card on the right. */
function ProfileVariantB({
  profile,
  onCopy,
}: {
  profile: StudentProfile;
  onCopy: () => void;
}) {
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
      <div className="rounded-xl border border-border bg-popover p-6">
        <div className="size-24 rounded-2xl bg-primary shadow-md flex items-center justify-center text-primary-foreground text-3xl font-bold">
          {getInitials(profile)}
        </div>
        <h1 className="mt-4 text-xl font-bold text-foreground">
          {getFullName(profile)}
        </h1>
        <div className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
          <span>ID: {profile.schoolStudentId}</span>
          <CopyIdButton onCopy={onCopy} />
        </div>
        <Badge variant="success" className="mt-3 inline-flex items-center gap-1">
          <BadgeCheck size={12} />
          Verified student
        </Badge>

        <div className="mt-6 space-y-4 border-t border-border pt-5">
          <div>
            <p className="text-[11px] font-medium tracking-wide text-muted-foreground/60 uppercase mb-1">
              Program
            </p>
            <p className="text-sm font-medium text-foreground flex items-start gap-1.5">
              <GraduationCap size={14} className="text-muted-foreground/60 shrink-0 mt-0.5" />
              {profile.course}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium tracking-wide text-muted-foreground/60 uppercase mb-1">
              Year Level
            </p>
            <p className="text-sm font-medium text-foreground flex items-center gap-1.5">
              <BookOpen size={14} className="text-muted-foreground/60 shrink-0" />
              {profile.yearLevel}
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-popover p-6">
        <SectionTitle>Account Details</SectionTitle>
        <dl>
          <FactRow label="First Name">{profile.firstName}</FactRow>
          {profile.middleName && (
            <FactRow label="Middle Name">{profile.middleName}</FactRow>
          )}
          <FactRow label="Last Name">{profile.lastName}</FactRow>
          {profile.suffix && <FactRow label="Suffix">{profile.suffix}</FactRow>}
          <FactRow label="Email Address">
            <span className="inline-flex items-center gap-1.5">
              <Mail size={14} className="text-muted-foreground/60 shrink-0" />
              {profile.email}
            </span>
          </FactRow>
          <FactRow label="Student ID">{profile.schoolStudentId}</FactRow>
        </dl>
        <p className="mt-4 text-sm text-muted-foreground">
          Account information is read-only. Contact your administrator if any
          detail needs correction.
        </p>
      </div>
    </div>
  );
}

/** Variant C — compact band on top, three definition columns below. */
function ProfileVariantC({
  profile,
  onCopy,
}: {
  profile: StudentProfile;
  onCopy: () => void;
}) {
  const columns: { title: string; facts: { label: string; value: React.ReactNode }[] }[] = [
    {
      title: 'Personal Information',
      facts: [
        { label: 'First Name', value: profile.firstName },
        ...(profile.middleName
          ? [{ label: 'Middle Name', value: profile.middleName }]
          : []),
        { label: 'Last Name', value: profile.lastName },
        ...(profile.suffix ? [{ label: 'Suffix', value: profile.suffix }] : []),
      ],
    },
    {
      title: 'Contact & Identification',
      facts: [
        {
          label: 'Email Address',
          value: (
            <span className="inline-flex items-center gap-1.5">
              <Mail size={14} className="text-muted-foreground/60 shrink-0" />
              {profile.email}
            </span>
          ),
        },
        {
          label: 'Student ID',
          value: (
            <span className="inline-flex items-center gap-1">
              {profile.schoolStudentId}
              <CopyIdButton onCopy={onCopy} />
            </span>
          ),
        },
      ],
    },
    {
      title: 'Academic Information',
      facts: [
        {
          label: 'Program',
          value: (
            <span className="inline-flex items-start gap-1.5">
              <GraduationCap size={14} className="text-muted-foreground/60 shrink-0 mt-0.5" />
              {profile.course}
            </span>
          ),
        },
        {
          label: 'Year Level',
          value: (
            <span className="inline-flex items-center gap-1.5">
              <BookOpen size={14} className="text-muted-foreground/60 shrink-0" />
              {profile.yearLevel}
            </span>
          ),
        },
      ],
    },
  ];

  return (
    <div className="rounded-xl border border-border bg-popover overflow-hidden">
      <div className="flex flex-wrap items-center gap-4 bg-muted px-6 py-5">
        <div className="size-14 rounded-full bg-primary shadow-md flex items-center justify-center text-primary-foreground text-lg font-bold shrink-0">
          {getInitials(profile)}
        </div>
        <div className="min-w-0">
          <h1 className="text-lg font-bold text-foreground truncate">
            {getFullName(profile)}
          </h1>
          <p className="text-sm text-muted-foreground">
            ID: {profile.schoolStudentId}
          </p>
          <p className="text-xs text-muted-foreground mt-0.5">
            Read-only — contact your administrator to correct a detail.
          </p>
        </div>
        <Badge variant="success" className="ml-auto flex items-center gap-1 shrink-0">
          <BadgeCheck size={12} />
          Verified student
        </Badge>
      </div>

      <div className="grid sm:grid-cols-3">
        {columns.map((column, index) => (
          <section
            key={column.title}
            className={`p-6 ${index > 0 ? 'border-t border-border sm:border-t-0 sm:border-l' : ''}`}
          >
            <SectionTitle>{column.title}</SectionTitle>
            <dl className="space-y-4">
              {column.facts.map((fact) => (
                <div key={fact.label}>
                  <dt className="text-[11px] font-medium tracking-wide text-muted-foreground/60 uppercase mb-1">
                    {fact.label}
                  </dt>
                  <dd className="text-sm font-medium text-foreground break-words">
                    {fact.value}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </div>
  );
}

function PrototypeSwitcher({
  current,
  onSelect,
}: {
  current: VariantKey;
  onSelect: (key: VariantKey) => void;
}) {
  const index = VARIANTS.findIndex((v) => v.key === current);
  const cycle = (delta: number) => {
    const next = VARIANTS[(index + delta + VARIANTS.length) % VARIANTS.length];
    onSelect(next.key);
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = document.activeElement;
      const tag = target?.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target?.getAttribute('contenteditable') === 'true'
      ) {
        return;
      }
      if (event.key === 'ArrowLeft') cycle(-1);
      if (event.key === 'ArrowRight') cycle(1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const currentVariant = VARIANTS[index];

  return (
    <div className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1 rounded-full bg-foreground p-1.5 shadow-lg">
      <button
        onClick={() => cycle(-1)}
        className="rounded-full p-2 text-background transition-colors hover:bg-background/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-background"
        aria-label="Previous prototype variant"
      >
        <ChevronLeft size={16} />
      </button>
      <span className="px-2 text-sm font-medium whitespace-nowrap text-background">
        <span className="font-bold tracking-wide">PROTOTYPE</span>
        {' · '}
        {currentVariant.key} ({currentVariant.name})
      </span>
      <button
        onClick={() => cycle(1)}
        className="rounded-full p-2 text-background transition-colors hover:bg-background/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-background"
        aria-label="Next prototype variant"
      >
        <ChevronRight size={16} />
      </button>
    </div>
  );
}

export default function MyProfile() {
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [variant, setVariant] = useState<VariantKey>(() => {
    const param = new URLSearchParams(window.location.search).get('variant');
    return isVariantKey(param) ? param : 'A';
  });

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await profileService.getMyProfile();
      setProfile(data);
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

  const selectVariant = useCallback((key: VariantKey) => {
    setVariant(key);
    const url = new URL(window.location.href);
    url.searchParams.set('variant', key);
    window.history.replaceState(null, '', url);
  }, []);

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

  const isPrototype = import.meta.env.DEV;

  return (
    <div className="flex-1 min-w-0">
      {(!isPrototype || variant === 'A') && (
        <ProfileVariantA profile={profile} onCopy={copyStudentId} />
      )}
      {isPrototype && variant === 'B' && (
        <ProfileVariantB profile={profile} onCopy={copyStudentId} />
      )}
      {isPrototype && variant === 'C' && (
        <ProfileVariantC profile={profile} onCopy={copyStudentId} />
      )}
      {isPrototype && (
        <PrototypeSwitcher current={variant} onSelect={selectVariant} />
      )}
    </div>
  );
}
