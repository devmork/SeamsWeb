import type {
  AcademicProgram,
  YearLevel,
} from '@/features/super-admin/programs-year-levels';

/** Mirrors `SeamsApp.DTOs.Attendance.AttendanceResponse`. */
export interface CountedSession {
  attendanceId: number;
  eventId: number;
  title: string | null;
  /** Calendar date of the session in Philippine Time ("yyyy-MM-dd"). */
  date: string;
  logType: string | null;
  startTime: string;
  endTime: string;
}

/** Mirrors `SeamsApp.DTOs.AttendanceRecords.AbsenceReportRowResponse`. */
export interface AbsenceReportRow {
  /** The exact Student ID Number (school student id). */
  schoolStudentId: string;
  fullName: string;
  programId: number | null;
  programName: string | null;
  yearLevelId: number | null;
  yearLevelName: string | null;
  yearLevelSortOrder: number | null;
  totalAbsences: number;
}

/** Mirrors `SeamsApp.DTOs.AttendanceRecords.AbsenceReportResponse`. */
export interface AbsenceReport {
  eventId: number;
  eventTitle: string | null;
  departmentName: string | null;
  countedSessions: CountedSession[];
  rows: AbsenceReportRow[];
  /** Distinct Programs in the targeted roster (before admin filters), deactivated values flagged. */
  programFacets: AcademicProgram[];
  /** Distinct Year Levels in the targeted roster (before admin filters), deactivated values flagged. */
  yearLevelFacets: YearLevel[];
}
