/** Mirrors `SeamsApp.DTOs.School.SchoolResponse` (camelCase on the wire). */
export interface ManagedSchool {
  schoolId: number;
  name: string;
  emailDomains: string[];
  /** 1 = operating, 0 = closed. */
  active: number;
  /** The school admin's email: the accepted account, else the pending invitation. */
  adminEmail: string | null;
  subscriptionStatus: SubscriptionStatus;
  statusChangedAt: string | null;
}

export type SubscriptionStatus = 'active' | 'trial' | 'past_due' | 'suspended';

export const SUBSCRIPTION_STATUSES: SubscriptionStatus[] = [
  'active',
  'trial',
  'past_due',
  'suspended',
];

/** What a school's state means for its users, in plain language. */
export function schoolAccessLabel(school: ManagedSchool): string {
  if (school.active !== 1) return 'Closed — users cannot log in';
  if (school.subscriptionStatus === 'suspended')
    return 'Suspended — users cannot log in';
  return 'Open';
}

export function subscriptionVariant(
  status: SubscriptionStatus,
): 'success' | 'secondary' | 'outline' | 'danger' {
  switch (status) {
    case 'active':
      return 'success';
    case 'trial':
      return 'outline';
    case 'past_due':
      return 'secondary';
    case 'suspended':
      return 'danger';
  }
}
