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
 * Scan flow phases. #88 extends this union with submitting/success and #89
 * with the refusal state; #87 only reaches `detected`.
 */
export type ScanPhase =
  | { status: 'idle' }
  | { status: 'detected'; token: string };
