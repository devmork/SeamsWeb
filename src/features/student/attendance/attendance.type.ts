export const AttendanceMarkStatus = {
  Absent: 0,
  Present: 1,
  Upcoming: 2,
  Ongoing: 3,
} as const;

export type AttendanceMarkStatus =
  (typeof AttendanceMarkStatus)[keyof typeof AttendanceMarkStatus];

export interface AttendanceSessionMark {
  recordId: number;
  attendanceId: number;
  session: string;
  /** Calendar date of the session ("yyyy-MM-dd", Philippine Time). */
  date: string;
  startTime: string;
  endTime: string;
  status: AttendanceMarkStatus;
}

export interface EventAttendanceGroup {
  eventId: number;
  eventTitle: string;
  /** The department that staged the event; history is grouped by it. */
  departmentName: string | null;
  /** Earliest session date ("yyyy-MM-dd"); null when the event has no sessions yet. */
  date: string | null;
  sessions: AttendanceSessionMark[];
}

export interface AttendanceHistorySummary {
  totalPresent: number;
  totalAbsent: number;
}
