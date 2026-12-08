export const ApplicationStatus = {
  PENDING: 1,
  APPROVED: 2,
  REJECTED: 3,
} as const;

export interface Applicant {
  applicationId: number;
  firstName: string;
  middleName?: string | null;
  lastName: string;
  suffix?: string | null;
  email: string;
  schoolStudentId: string;
  yearLevel: string;
  yearLevelId: number;
  course: string;
  programId: number;
  photoUrl?: string | null;
  status: number;
}

export type CheckApplicationAvailabilityResponse = {
  emailRegistered: boolean;
  emailPending: boolean;
  schoolStudentIdTaken: boolean;
  emailTaken: boolean;
  isAvailable: boolean;
};
