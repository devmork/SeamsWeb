import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  CircleAlert,
  CircleCheck,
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
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type { CameraPhase, ScanPhase } from '../scan.type';

type CameraErrorPhase = Exclude<CameraPhase, 'starting' | 'running'>;

interface CameraErrorContent {
  icon: LucideIcon;
  title: string;
  description: string;
  canRetry: boolean;
}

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
];

function CameraStatusPill({
  phase,
  paused,
}: {
  phase: CameraPhase;
  paused: boolean;
}) {
  if (paused) {
    return (
      <Badge variant="secondary" className="gap-1.5" role="status">
        <span
          aria-hidden="true"
          className="size-1.5 rounded-full bg-muted-foreground"
        />
        Scan paused
      </Badge>
    );
  }

  if (phase === 'starting') {
    return (
      <Badge variant="outline" className="gap-1.5" role="status">
        <LoaderCircle aria-hidden="true" className="animate-spin" />
        Starting camera…
      </Badge>
    );
  }

  if (phase === 'running') {
    return (
      <Badge variant="success" className="gap-1.5" role="status">
        <span
          aria-hidden="true"
          className="size-1.5 rounded-full bg-emerald-500"
        />
        Camera live
      </Badge>
    );
  }

  return (
    <Badge variant="outline" className="gap-1.5" role="status">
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
    setScanPhase({ status: 'idle' });
    setCameraPhase('starting');
    setCameraActive(true);
    setCameraKey((key) => key + 1);
  }, [stopStream]);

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
  // and move from `starting` to `running` once it exists. Stops on its own
  // when the camera errors, unmounts, or starts.
  useEffect(() => {
    if (!cameraActive) return;
    let cancelled = false;
    let attempts = 0;

    const interval = window.setInterval(() => {
      if (cancelled) return;
      const stream = scannerRef.current?.getStream() ?? null;
      if (stream && stream.getVideoTracks().length > 0) {
        streamRef.current = stream;
        setCameraPhase((phase) => (phase === 'starting' ? 'running' : phase));
        window.clearInterval(interval);
        return;
      }
      attempts += 1;
      if (attempts >= 50) window.clearInterval(interval);
    }, 100);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [cameraActive, cameraKey]);

  const handleScan = useCallback((codes: IDetectedBarcode[]) => {
    const token = codes[0]?.rawValue.trim();
    if (!token) return;
    // Keep only the first decoded value; ticket #88 submits it from here.
    setScanPhase((current) =>
      current.status === 'idle' ? { status: 'detected', token } : current,
    );
  }, []);

  const isDetected = scanPhase.status === 'detected';
  const errorContent =
    cameraPhase === 'starting' || cameraPhase === 'running'
      ? null
      : CAMERA_ERROR_CONTENT[cameraPhase];
  const ErrorIcon = errorContent?.icon;

  return (
    <div className="mx-auto w-full max-w-5xl">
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
        <CameraStatusPill phase={cameraPhase} paused={isDetected} />
      </header>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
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
              {cameraActive && (
                <Scanner
                  key={cameraKey}
                  ref={scannerRef}
                  onScan={handleScan}
                  onError={handleCameraError}
                  constraints={{ facingMode: { ideal: 'environment' } }}
                  formats={['qr_code']}
                  paused={isDetected}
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
              {cameraPhase === 'running' && !isDetected && (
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

              {isDetected && (
                <div
                  role="status"
                  className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-zinc-950/75 px-6 text-center"
                >
                  <LoaderCircle
                    aria-hidden="true"
                    className="size-7 animate-spin text-emerald-400"
                  />
                  <p className="text-sm font-semibold text-white">
                    QR detected — verifying…
                  </p>
                  <p className="max-w-xs text-xs text-white/60">
                    Keep this page open while we check the code.
                  </p>
                </div>
              )}

              {errorContent && ErrorIcon && (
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
        <aside className="flex flex-col gap-5">
          <Card>
            <CardHeader>
              <CardTitle className="text-foreground">How to scan</CardTitle>
              <CardDescription>Three quick steps.</CardDescription>
            </CardHeader>
            <CardContent>
              <ol className="flex flex-col gap-4">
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
              <p className="rounded-lg bg-muted px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">
                The session code changes every 15 seconds. Camera access needs
                HTTPS or localhost.
              </p>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
