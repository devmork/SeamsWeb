/**
 * Response body of `POST /attendance-record/scan`. Event and session labels
 * are resolved separately from the student attendance history (see #88).
 */
export interface ScanResult {
  recordID: number;
  attendanceID: number;
  schoolStudentID: string;
  fullName: string;
  yearLevel: string;
  course: string;
  /** 1 = present. */
  status: number;
  timestamp: string;
}

/**
 * Event and session labels for a successful scan, matched out of the student
 * attendance history by `attendanceId`. Best-effort: a scan can succeed
 * without them.
 */
export interface ScanSessionDetails {
  eventTitle: string;
  session: string;
  startTime: string;
  endTime: string;
}

/** Camera lifecycle phases shown by the scanner surface. */
export type CameraPhase =
  | 'starting'
  | 'running'
  | 'permission-denied'
  | 'no-camera'
  | 'in-use'
  | 'insecure-context'
  | 'unsupported'
  | 'error';

/**
 * Scan flow phases.
 *
 * `refused` carries the exact text to show: the API's own `error` message for
 * a `409`, or a generic retry message for network/server failures.
 */
export type ScanPhase =
  | { status: 'idle' }
  | { status: 'submitting' }
  | {
      status: 'success';
      result: ScanResult;
      details: ScanSessionDetails | null;
    }
  | { status: 'refused'; message: string };
