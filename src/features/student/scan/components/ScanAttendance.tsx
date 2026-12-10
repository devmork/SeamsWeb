import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  Check,
  CircleAlert,
  CircleCheck,
  ClipboardCheck,
  Clock,
  Hand,
  LoaderCircle,
  LockKeyhole,
  QrCode,
  RefreshCw,
  ScanQrCode,
  ShieldAlert,
  VideoOff,
  type LucideIcon,
} from 'lucide-react';
import {
  Scanner,
  type IDetectedBarcode,
  type IScannerError,
  type IScannerHandle,
  type ScannerErrorKind,
} from '@yudiel/react-qr-scanner';
import { Link } from '@tanstack/react-router';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { attendanceService } from '@/features/student/attendance';
import type { CameraPhase, ScanPhase, ScanSessionDetails } from '../scan.type';
import scanService, { getScanRefusalMessage } from '../services/ScanService';
import { formatTimeOfDay } from '@/shared/domain/attendances/session-time';

type CameraErrorPhase = Exclude<CameraPhase, 'starting' | 'running'>;

/**
 * Shown for network, timeout and server failures (or a `409` without usable
 * API copy) instead of leaking raw infrastructure text.
 */
const GENERIC_SCAN_ERROR =
  'We couldn’t check that code. Check your connection and try again.';

/**
 * After resuming, ignore the exact token that just finished until the camera
 * has had a moment to see a fresh frame. This stops a still-visible stale or
 * already-recorded code from immediately resubmitting.
 */
const RESUBMIT_COOLDOWN_MS = 3_000;

interface CameraErrorContent {
  icon: LucideIcon;
  title: string;
  description: string;
  canRetry: boolean;
}

/** How often to look for the live camera stream while starting. */
const CAMERA_POLL_MS = 100;
/**
 * Give slow devices and permission prompts a fair chance before falling back
 * to the retryable `error` state. The overlay must never hang forever.
 */
const CAMERA_START_BUDGET_MS = 10_000;

const CAMERA_ERROR_CONTENT: Record<CameraErrorPhase, CameraErrorContent> = {
  'permission-denied': {
    icon: LockKeyhole,
    title: 'Camera permission needed',
    description:
      'Allow camera access for this site in your browser settings, then try again. Look for the camera icon in the address bar, or check your browser’s site permissions.',
    canRetry: true,
  },
  'no-camera': {
    icon: VideoOff,
    title: 'No camera found',
    description:
      'This device does not have a camera available. Open this page on a phone or a computer with a webcam.',
    canRetry: true,
  },
  'in-use': {
    icon: CameraOff,
    title: 'Camera is in use',
    description:
      'Another app or browser tab is already using the camera. Close it, then try again.',
    canRetry: true,
  },
  'insecure-context': {
    icon: ShieldAlert,
    title: 'Secure connection required',
    description:
      'Camera access needs HTTPS or localhost. Open the portal over a secure connection, then try again.',
    canRetry: true,
  },
  unsupported: {
    icon: CameraOff,
    title: 'Browser not supported',
    description:
      'This browser cannot open the camera for QR scanning. Use the latest Chrome, Edge, Firefox, or Safari.',
    canRetry: false,
  },
  error: {
    icon: CircleAlert,
    title: 'Camera unavailable',
    description:
      'The camera could not start. Check that it is connected and not blocked by another app, then try again.',
    canRetry: true,
  },
};

const CAMERA_PHASE_FROM_ERROR: Record<ScannerErrorKind, CameraPhase> = {
  'permission-denied': 'permission-denied',
  security: 'permission-denied',
  'no-camera': 'no-camera',
  overconstrained: 'no-camera',
  'in-use': 'in-use',
  'insecure-context': 'insecure-context',
  unsupported: 'unsupported',
  aborted: 'error',
  'type-error': 'error',
  unknown: 'error',
};

const SCAN_STEPS = [
  {
    icon: QrCode,
    title: 'Ask the officer to open the session QR',
    body: 'The code is displayed on the officer’s Session QR screen.',
  },
  {
    icon: Hand,
    title: 'Hold steady over the code',
    body: 'Keep the whole code inside the frame, about a hand’s width from the camera.',
  },
  {
    icon: CircleCheck,
    title: 'Wait for confirmation',
    body: 'The camera pauses automatically as soon as a code is read.',
  },
  {
    icon: ClipboardCheck,
    title: 'Verify your record',
    body: 'Your mark appears in Attendance history. If it is missing, scan again while the session is ongoing.',
  },
];

function parseDate(value: string): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatClockTime(value: string): string {
  // Session start/end arrive as Philippine Time times-of-day ("HH:mm:ss").
  if (!value.includes('T')) return formatTimeOfDay(value);
  const date = parseDate(value);
  if (!date) return value;
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

/** Time of the record, with the date prefixed when it is not today. */
function formatRecordTime(timestamp: string): string {
  const date = parseDate(timestamp);
  if (!date) return timestamp;

  const time = date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
  const now = new Date();
  const isToday =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();
  if (isToday) return time;

  const day = date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  return `${day}, ${time}`;
}

/**
 * Best-effort event/session labels for a successful scan. The scan response
 * only carries the Attendance id, so look it up in the student history and
 * degrade quietly when it is missing.
 */
async function resolveScanDetails(
  attendanceId: number,
): Promise<ScanSessionDetails | null> {
  try {
    const groups = await attendanceService.getMyAttendanceHistory();
    for (const group of groups) {
      const session = group.sessions.find(
        (entry) => entry.attendanceId === attendanceId,
      );
      if (session) {
        return {
          eventTitle: group.eventTitle,
          session: session.session,
          startTime: session.startTime,
          endTime: session.endTime,
        };
      }
    }
  } catch {
    // Never let the history lookup turn a successful scan into an error.
  }
  return null;
}

function CameraStatusPill({
  phase,
  scanPhase,
}: {
  phase: CameraPhase;
  scanPhase: ScanPhase;
}) {
  if (scanPhase.status === 'submitting') {
    return (
      <Badge variant="outline" className="gap-1.5">
        <LoaderCircle aria-hidden="true" className="animate-spin" />
        Checking…
      </Badge>
    );
  }

  if (scanPhase.status === 'success') {
    return (
      <Badge variant="success" className="gap-1.5">
        <Check aria-hidden="true" />
        Recorded
      </Badge>
    );
  }

  if (scanPhase.status === 'refused') {
    return (
      <Badge variant="outline" className="gap-1.5">
        <CircleAlert aria-hidden="true" />
        Not recorded
      </Badge>
    );
  }

  if (phase === 'starting') {
    return (
      <Badge variant="outline" className="gap-1.5">
        <LoaderCircle aria-hidden="true" className="animate-spin" />
        Starting camera…
      </Badge>
    );
  }

  if (phase === 'running') {
    return (
      <Badge variant="success" className="gap-1.5">
        <span
          aria-hidden="true"
          className="size-1.5 rounded-full bg-emerald-500"
        />
        Camera live
      </Badge>
    );
  }

  return (
    <Badge variant="outline" className="gap-1.5">
      <CameraOff aria-hidden="true" />
      Camera off
    </Badge>
  );
}

export default function ScanAttendance() {
  const [cameraPhase, setCameraPhase] = useState<CameraPhase>('starting');
  const [scanPhase, setScanPhase] = useState<ScanPhase>({ status: 'idle' });
  const [cameraActive, setCameraActive] = useState(true);
  // Remounting the Scanner is how a retry restarts the camera without a
  // page reload.
  const [cameraKey, setCameraKey] = useState(0);

  const scannerRef = useRef<IScannerHandle>(null);
  const streamRef = useRef<MediaStream | null>(null);
  // Synchronous guard: the first frame wins before the next render lands, so
  // a burst of decoded frames can never start a second request.
  const submittingRef = useRef(false);
  // Mirror the phase synchronously so a decoded frame cannot start a request
  // before React has re-rendered the paused scanner.
  const phaseRef = useRef<ScanPhase>({ status: 'idle' });
  // The token behind the current success/refusal, plus the short same-token
  // cooldown that applies when scanning resumes.
  const lastTokenRef = useRef<string | null>(null);
  const cooldownTokenRef = useRef<string | null>(null);
  const cooldownUntilRef = useRef(0);

  const updatePhase = useCallback((next: ScanPhase) => {
    phaseRef.current = next;
    setScanPhase(next);
  }, []);

  const armCooldown = useCallback((token: string | null) => {
    cooldownTokenRef.current = token;
    cooldownUntilRef.current = token ? Date.now() + RESUBMIT_COOLDOWN_MS : 0;
  }, []);

  const stopStream = useCallback(() => {
    const stream =
      streamRef.current ?? scannerRef.current?.getStream() ?? null;
    stream?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  // Belt and braces: the library stops the camera on unmount, but keep a
  // direct handle on the stream so leaving the page always releases it.
  useEffect(() => {
    return () => stopStream();
  }, [stopStream]);

  const startCamera = useCallback(() => {
    stopStream();
    submittingRef.current = false;
    updatePhase({ status: 'idle' });
    setCameraPhase('starting');
    setCameraActive(true);
    setCameraKey((key) => key + 1);
  }, [stopStream, updatePhase]);

  const handleCameraError = useCallback(
    (error: IScannerError) => {
      // Aborted starts are expected while pausing or unmounting.
      if (error.kind === 'aborted') return;
      stopStream();
      setCameraActive(false);
      setCameraPhase(CAMERA_PHASE_FROM_ERROR[error.kind]);
    },
    [stopStream],
  );

  // The library has no "camera started" callback, so poll for the live stream
  // and move from `starting` to `running` once it exists. If the budget runs
  // out (slow device or an unanswered permission prompt), fall through to the
  // retryable error state instead of showing the starting overlay forever.
  useEffect(() => {
    if (!cameraActive) return;
    let cancelled = false;
    let elapsed = 0;

    const interval = window.setInterval(() => {
      if (cancelled) return;
      const stream = scannerRef.current?.getStream() ?? null;
      if (stream && stream.getVideoTracks().length > 0) {
        streamRef.current = stream;
        setCameraPhase((phase) => (phase === 'starting' ? 'running' : phase));
        window.clearInterval(interval);
        return;
      }
      elapsed += CAMERA_POLL_MS;
      if (elapsed >= CAMERA_START_BUDGET_MS) {
        window.clearInterval(interval);
        stopStream();
        setCameraActive(false);
        setCameraPhase((phase) => (phase === 'starting' ? 'error' : phase));
      }
    }, CAMERA_POLL_MS);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [cameraActive, cameraKey, stopStream]);

  const resetToIdle = useCallback(() => {
    // Releasing the guard here is what allows the next Session to be scanned;
    // the Scanner itself stays mounted and simply resumes. Restart the
    // cooldown so the frame that produced the last result cannot replay.
    armCooldown(lastTokenRef.current);
    submittingRef.current = false;
    updatePhase({ status: 'idle' });
  }, [armCooldown, updatePhase]);

  const handleScan = useCallback(
    (codes: IDetectedBarcode[]) => {
      const token = codes[0]?.rawValue.trim();
      if (!token) return;

      // A refusal or success is on screen: the scanner is paused and no
      // submission may start until the Student acts.
      if (submittingRef.current || phaseRef.current.status !== 'idle') return;

      if (
        cooldownTokenRef.current === token &&
        Date.now() < cooldownUntilRef.current
      ) {
        return;
      }
      // A different code clears the cooldown immediately.
      if (cooldownTokenRef.current !== token) armCooldown(null);

      submittingRef.current = true;
      lastTokenRef.current = token;
      updatePhase({ status: 'submitting' });

      void (async () => {
        try {
          const result = await scanService.submitToken(token);
          // Show the confirmation immediately; labels are an enhancement.
          updatePhase({ status: 'success', result, details: null });

          const details = await resolveScanDetails(result.attendanceID);
          if (!details) return;
          if (
            phaseRef.current.status === 'success' &&
            phaseRef.current.result.recordID === result.recordID
          ) {
            updatePhase({ ...phaseRef.current, details });
          }
        } catch (error) {
          // 409 with `{ error }` is the API's own explanation; anything else
          // is a retryable failure we describe generically.
          const refusal = getScanRefusalMessage(error);
          // Guard the frame immediately, in case it decodes once more before
          // the pause lands. "Try again" restarts the window, so reading the
          // message cannot cause an instant re-refusal loop.
          armCooldown(token);
          updatePhase({
            status: 'refused',
            message: refusal ?? GENERIC_SCAN_ERROR,
          });
        } finally {
          // Release the single-submission guard so the next scan can start;
          // the phase keeps the scanner paused until Try again.
          submittingRef.current = false;
        }
      })();
    },
    [armCooldown, updatePhase],
  );

  const isIdle = scanPhase.status === 'idle';
  const errorContent =
    cameraPhase === 'starting' || cameraPhase === 'running'
      ? null
      : CAMERA_ERROR_CONTENT[cameraPhase];
  const ErrorIcon = errorContent?.icon;

  const sessionWindow =
    scanPhase.status === 'success' &&
    scanPhase.details &&
    scanPhase.details.startTime &&
    scanPhase.details.endTime
      ? `${formatClockTime(scanPhase.details.startTime)} – ${formatClockTime(
          scanPhase.details.endTime,
        )}`
      : null;

  // One persistent live region announces progress and success. Refusals are
  // announced by the visible `role="alert"` panel instead of being repeated
  // here.
  const liveScanMessage =
    scanPhase.status === 'submitting'
      ? 'Checking your attendance…'
      : scanPhase.status === 'success'
        ? `You’re marked present. Attendance recorded at ${formatRecordTime(
            scanPhase.result.timestamp,
          )}.`
        : '';

  return (
    <div className="mx-auto w-full max-w-5xl">
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {liveScanMessage}
      </div>

      {/* Page header */}
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-popover px-5 py-4 shadow-md ring-1 ring-border">
        <div className="flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <ScanQrCode aria-hidden="true" className="size-5" />
          </div>
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-foreground">
              Scan Attendance
            </h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Point your camera at the session QR the officer is displaying.
            </p>
          </div>
        </div>
        <CameraStatusPill phase={cameraPhase} scanPhase={scanPhase} />
      </header>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        {scanPhase.status === 'refused' && (
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3.5 lg:col-span-2">
            <div
              role="alert"
              aria-atomic="true"
              className="flex min-w-0 flex-1 items-start gap-3 text-destructive"
            >
              <CircleAlert
                aria-hidden="true"
                className="mt-0.5 size-5 shrink-0"
              />
              <p className="text-sm font-medium leading-relaxed">
                {scanPhase.message}
              </p>
            </div>
            <Button
              variant="outline"
              size="lg"
              onClick={resetToIdle}
              className="shrink-0 border-destructive/30 bg-background text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              <RefreshCw aria-hidden="true" />
              Try again
            </Button>
          </div>
        )}

        {/* Scanner — the focal card */}
        <Card className="overflow-hidden">
          <CardHeader className="flex-row items-center justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-foreground">
                <Camera
                  aria-hidden="true"
                  className="size-4 text-muted-foreground"
                />
                Camera
              </CardTitle>
              <CardDescription>Live view from your device camera.</CardDescription>
            </div>
            <Badge variant="outline" className="hidden sm:inline-flex">
              QR only
            </Badge>
          </CardHeader>
          <CardContent>
            <div className="relative aspect-square overflow-hidden rounded-xl border border-border bg-zinc-950 shadow-[inset_0_0_80px_rgba(0,0,0,0.45)] sm:aspect-[4/3]">
              {/* The Scanner stays mounted for the whole visit so "Scan
                  another" can resume it without restarting the camera. */}
              {cameraActive && (
                <Scanner
                  key={cameraKey}
                  ref={scannerRef}
                  onScan={handleScan}
                  onError={handleCameraError}
                  constraints={{ facingMode: { ideal: 'environment' } }}
                  formats={['qr_code']}
                  paused={!isIdle}
                  components={{
                    finder: false,
                    torch: false,
                    zoom: false,
                    onOff: false,
                  }}
                  classNames={{
                    container: 'h-full w-full',
                    video: 'h-full w-full object-cover',
                  }}
                  sound={false}
                />
              )}

              {/* Quiet corner brackets + caption while scanning. */}
              {cameraPhase === 'running' && isIdle && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-10"
                >
                  <span className="absolute left-5 top-5 size-9 rounded-tl-lg border-l-2 border-t-2 border-white/70" />
                  <span className="absolute right-5 top-5 size-9 rounded-tr-lg border-r-2 border-t-2 border-white/70" />
                  <span className="absolute bottom-5 left-5 size-9 rounded-bl-lg border-b-2 border-l-2 border-white/70" />
                  <span className="absolute bottom-5 right-5 size-9 rounded-br-lg border-b-2 border-r-2 border-white/70" />
                  <p className="absolute inset-x-0 bottom-4 text-center text-xs font-medium text-white/80 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
                    Align the QR code inside the frame
                  </p>
                </div>
              )}

              {cameraPhase === 'starting' && (
                <div
                  role="status"
                  className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-zinc-950/70 px-6 text-center"
                >
                  <LoaderCircle
                    aria-hidden="true"
                    className="size-7 animate-spin text-white/80"
                  />
                  <p className="text-sm font-semibold text-white">
                    Starting camera…
                  </p>
                  <p className="max-w-xs text-xs text-white/60">
                    Allow camera access if your browser asks.
                  </p>
                </div>
              )}

              {scanPhase.status === 'submitting' && (
                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-zinc-950/75 px-6 text-center">
                  <LoaderCircle
                    aria-hidden="true"
                    className="size-7 animate-spin text-emerald-400"
                  />
                  <p className="text-sm font-semibold text-white">
                    Checking your attendance…
                  </p>
                  <p className="max-w-xs text-xs text-white/60">
                    Keep this page open while we record it.
                  </p>
                </div>
              )}

              {scanPhase.status === 'success' && (
                <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 overflow-y-auto bg-popover px-6 py-6 text-center">
                  <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                    <Check aria-hidden="true" className="size-6" />
                  </div>
                  <p className="text-lg font-semibold tracking-tight text-foreground">
                    You’re marked present
                  </p>

                  {scanPhase.details ? (
                    <div className="flex flex-col gap-0.5">
                      <p className="text-sm font-medium text-foreground">
                        {scanPhase.details.eventTitle}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {scanPhase.details.session}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Recorded at{' '}
                        {formatRecordTime(scanPhase.result.timestamp)}
                      </p>
                      {sessionWindow && (
                        <p className="mt-1 flex items-center justify-center gap-1 text-xs text-muted-foreground">
                          <Clock aria-hidden="true" className="size-3" />
                          Session {sessionWindow}
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Attendance recorded at{' '}
                      {formatRecordTime(scanPhase.result.timestamp)}
                    </p>
                  )}

                  <Button
                    size="lg"
                    autoFocus
                    onClick={resetToIdle}
                    className="mt-1"
                  >
                    <ScanQrCode aria-hidden="true" />
                    Scan another
                  </Button>
                  <Link
                    to="/student/attendance-history"
                    className="rounded-md text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    View attendance history
                  </Link>
                </div>
              )}

              {errorContent && ErrorIcon && isIdle && (
                <div
                  role="alert"
                  className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 px-6 text-center"
                >
                  <div className="flex size-11 items-center justify-center rounded-full bg-white/10">
                    <ErrorIcon
                      aria-hidden="true"
                      className="size-5 text-white/80"
                    />
                  </div>
                  <p className="text-sm font-semibold text-white">
                    {errorContent.title}
                  </p>
                  <p className="max-w-sm text-xs leading-relaxed text-white/65">
                    {errorContent.description}
                  </p>
                  {errorContent.canRetry && (
                    <Button
                      variant="secondary"
                      size="lg"
                      onClick={startCamera}
                      className="mt-1"
                    >
                      <RefreshCw aria-hidden="true" />
                      Try again
                    </Button>
                  )}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Instructions */}
        <aside className="flex h-full flex-col gap-5">
          <Card className="flex h-full flex-col">
            <CardHeader>
              <CardTitle className="text-foreground">How to scan</CardTitle>
              <CardDescription>Four quick steps.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col">
              <ol className="flex flex-1 flex-col justify-between gap-4">
                {SCAN_STEPS.map((step, index) => {
                  const StepIcon = step.icon;
                  return (
                    <li key={step.title} className="flex gap-3">
                      <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                        <StepIcon aria-hidden="true" className="size-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground">
                          <span className="mr-1.5 tabular-nums text-muted-foreground">
                            {index + 1}.
                          </span>
                          {step.title}
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                          {step.body}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
