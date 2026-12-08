export interface Student {
  userId: number;
  studentId: number;
  firstName: string;
  middleName?: string;
  lastName: string;
  suffix?: string;
  email: string;
  schoolStudentId: string;
  /** Display name of the saved year level. */
  yearLevel: string;
  yearLevelId: number | null;
  /** Display name of the saved program. */
  course: string;
  programId: number | null;
  photoUrl?: string;
  status: number;
}

/** Mirrors `SeamsApp.DTOs.Student.StudentRequest` (no email on updates). */
export interface StudentRequest {
  firstName: string;
  middleName?: string;
  lastName: string;
  suffix?: string;
  schoolStudentId: string;
  yearLevelId?: number;
  programId?: number;
  photoUrl?: string;
  status?: number;
}
