import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarDays,
  Clock,
  LogIn,
  LogOut,
  Pause,
  Play,
  QrCode,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { getAllEvents } from '@/shared/domain/events/services/EventService';
import type { Event } from '@/shared/domain/events/event.type';
import {
  formatSessionDate as formatDate,
  formatTimeOfDay as formatTime,
  sessionInstantMs,
} from '@/shared/domain/attendances/session-time';
import { attendanceService } from '@/shared/domain/attendances';
import type { Attendance } from '@/shared/domain/attendances';
import type { AttendanceQrResponse } from '@/shared/domain/attendances';
import { attendanceRecordService } from '../services/AttendanceRecordService';
import {
  ATTENDANCE_STATUS,
  type AttendanceRecordResponse,
} from '../attendance-record.types';

function formatSessionLabel(session: Attendance): string {
  return `${session.title} — ${formatDate(session.date)}, ${formatTime(session.startTime)} – ${formatTime(session.endTime)}`;
}

function hasSessionEnded(session: Attendance, now: number): boolean {
  const endTime = sessionInstantMs(session.date, session.endTime);
  return Number.isFinite(endTime) && now >= endTime;
}

function hasSessionStarted(session: Attendance, now: number): boolean {
  const startTime = sessionInstantMs(session.date, session.startTime);
  return Number.isFinite(startTime) && now >= startTime;
}

function StatusBadge({ status }: { status: number }) {
  return status === ATTENDANCE_STATUS.Present ? (
    <Badge variant="success">Present</Badge>
  ) : (
    <Badge variant="danger">Absent</Badge>
  );
}

/**
 * Officer portal — a Monitor surface: the rotating session QR is the focal
 * object and the scan feed is a dense, glanceable list. Lives inside
 * AuthenticatedLayout, so it renders no chrome of its own.
 */
export default function ScanQR() {
  const [events, setEvents] = useState<Event[]>([]);
  const [sessions, setSessions] = useState<Attendance[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>('');
  const [selectedAttendanceId, setSelectedAttendanceId] = useState<string>('');
  const [isPaused, setIsPaused] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  const [loadingEvents, setLoadingEvents] = useState(true);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [loadingQr, setLoadingQr] = useState(false);

  const [qr, setQr] = useState<AttendanceQrResponse | null>(null);
  const [scanHistory, setScanHistory] = useState<AttendanceRecordResponse[]>([]);
  const [countdown, setCountdown] = useState<number>(0);

  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const selectedEvent = useMemo(
    () => events.find((e) => String(e.eventId) === selectedEventId) ?? null,
    [events, selectedEventId],
  );

  const selectedAttendance = useMemo(
    () =>
      sessions.find((s) => String(s.attendanceId) === selectedAttendanceId) ??
      null,
    [sessions, selectedAttendanceId],
  );

  // Events carry no dates or status: every active event stays selectable.
  // An event whose sessions have all ended simply offers no sessions below.
  const hasActiveEventSelection = selectedEvent !== null;
  const selectedSessionStarted =
    selectedAttendance !== null && hasSessionStarted(selectedAttendance, now);
  const hasActiveSessionSelection =
    hasActiveEventSelection &&
    selectedAttendance !== null &&
    !hasSessionEnded(selectedAttendance, now);
  const hasOngoingSessionSelection =
    hasActiveSessionSelection && selectedSessionStarted;

  const availableEvents = events;

  const availableSessions = useMemo(
    () => sessions.filter((session) => !hasSessionEnded(session, now)),
    [sessions, now],
  );

  // Base UI's Select.Value renders the label from `items`, not the raw
  // value — without these maps the triggers show ids ("1") instead of names.
  const eventItems = useMemo(
    () =>
      Object.fromEntries(
        availableEvents.map((event) => [String(event.eventId), event.title]),
      ),
    [availableEvents],
  );

  const sessionItems = useMemo(
    () =>
      Object.fromEntries(
        availableSessions.map((session) => [
          String(session.attendanceId),
          formatSessionLabel(session),
        ]),
      ),
    [availableSessions],
  );

  const stopQrTimers = useCallback(() => {
    if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
    if (countdownRef.current) clearInterval(countdownRef.current);
    refreshTimerRef.current = null;
    countdownRef.current = null;
  }, []);

  const qrRequestRef = useRef(0);
  const scanHistoryRequestRef = useRef(0);

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  // Clear the session selection as soon as its display window ends. The
  // clock interval above is shared by the selector filter and this boundary.
  useEffect(() => {
    if (selectedAttendance && hasSessionEnded(selectedAttendance, now)) {
      setSelectedAttendanceId('');
      setIsPaused(false);
      setQr(null);
      setScanHistory([]);
      setCountdown(0);
      setLoadingQr(false);
      qrRequestRef.current += 1;
      scanHistoryRequestRef.current += 1;
      stopQrTimers();
    }
  }, [now, selectedEvent, selectedAttendance, stopQrTimers]);

  // Load events once
  useEffect(() => {
    (async () => {
      try {
        setEvents(await getAllEvents());
      } catch {
        toast.error('Unable to load events.');
      } finally {
        setLoadingEvents(false);
      }
    })();
  }, []);

  // Load sessions whenever the event changes
  useEffect(() => {
    let cancelled = false;

    setSelectedAttendanceId('');
    setIsPaused(false);
    setSessions([]);
    setQr(null);
    setScanHistory([]);
    if (!selectedEventId) {
      setLoadingSessions(false);
      return () => {
        cancelled = true;
      };
    }

    setLoadingSessions(true);
    (async () => {
      try {
        const data = await attendanceService.getAttendanceByEventId(
          Number(selectedEventId),
        );
        if (!cancelled) setSessions(data);
      } catch {
        if (!cancelled) {
          toast.error('Unable to load attendance sessions for this event.');
        }
      } finally {
        if (!cancelled) setLoadingSessions(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [selectedEventId]);

  // Load scan history whenever the session changes
  useEffect(() => {
    const requestId = ++scanHistoryRequestRef.current;
    setScanHistory([]);
    if (!selectedAttendanceId) {
      setQr(null);
      return;
    }
    (async () => {
      try {
        const data = await attendanceRecordService.getByAttendanceId(
          Number(selectedAttendanceId),
        );
        if (scanHistoryRequestRef.current === requestId) setScanHistory(data);
      } catch {
        if (scanHistoryRequestRef.current === requestId) setScanHistory([]);
      }
    })();
    return () => {
      scanHistoryRequestRef.current += 1;
    };
  }, [selectedAttendanceId]);

  // Fetch + auto-refresh the rotating session QR
  const fetchQr = useCallback(async (attendanceId: number) => {
    const requestId = ++qrRequestRef.current;
    setLoadingQr(true);
    try {
      const data = await attendanceService.getAttendanceQr(attendanceId);
      if (
        qrRequestRef.current !== requestId ||
        selectedAttendanceId !== String(attendanceId) ||
        !selectedAttendance ||
        hasSessionEnded(selectedAttendance, Date.now())
      ) {
        return;
      }
      setQr(data);
      setCountdown(data.refreshInSeconds);
    } catch {
      if (qrRequestRef.current !== requestId) return;
      toast.error('Unable to load the session QR code.');
      setQr(null);
    } finally {
      if (qrRequestRef.current === requestId) setLoadingQr(false);
    }
  }, [selectedAttendance, selectedAttendanceId]);

  // QR codes exist only while the session is ongoing — the same window the
  // backend enforces on scans. Upcoming sessions show a "starts at" state.
  useEffect(() => {
    if (!selectedAttendanceId || !hasOngoingSessionSelection) {
      setQr(null);
      return;
    }
    void fetchQr(Number(selectedAttendanceId));

    return () => {
      qrRequestRef.current += 1;
      stopQrTimers();
    };
  }, [fetchQr, hasOngoingSessionSelection, selectedAttendanceId, stopQrTimers]);

  // Schedule refresh + countdown whenever a new QR is loaded
  useEffect(() => {
    if (!qr || !selectedAttendanceId || isPaused || loadingQr) return;

    stopQrTimers();

    countdownRef.current = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    refreshTimerRef.current = setTimeout(() => {
      fetchQr(Number(selectedAttendanceId));
    }, qr.refreshInSeconds * 1000);

    return () => {
      stopQrTimers();
    };
  }, [
    fetchQr,
    isPaused,
    loadingQr,
    qr?.token,
    selectedAttendanceId,
    stopQrTimers,
  ]);

  // Poll scan history periodically while a session is active
  useEffect(() => {
    if (!selectedAttendanceId) return;
    const interval = setInterval(async () => {
      const requestId = ++scanHistoryRequestRef.current;
      try {
        const data = await attendanceRecordService.getByAttendanceId(
          Number(selectedAttendanceId),
        );
        if (scanHistoryRequestRef.current === requestId) setScanHistory(data);
      } catch {
        // ignore
      }
    }, 5000);
    return () => {
      clearInterval(interval);
      scanHistoryRequestRef.current += 1;
    };
  }, [selectedAttendanceId]);

  const handleManualRefresh = () => {
    if (selectedAttendanceId && hasOngoingSessionSelection && !isPaused) {
      void fetchQr(Number(selectedAttendanceId));
    }
  };

  const handlePauseToggle = () => {
    if (!hasOngoingSessionSelection) return;
    if (isPaused) {
      setIsPaused(false);
      if (selectedAttendanceId) {
        void fetchQr(Number(selectedAttendanceId));
      }
      return;
    }
    setIsPaused(true);
  };

  const qrSrc = qr?.qrCode
    ? `data:image/png;base64,${qr.qrCode}`
    : null;

  const upcomingSelectedSession =
    hasActiveSessionSelection && !selectedSessionStarted
      ? selectedAttendance
      : null;

  const rotationRatio =
    qr && qr.refreshInSeconds > 0
      ? Math.max(0, Math.min(1, countdown / qr.refreshInSeconds))
      : 0;

  return (
    <div className="flex flex-col gap-5">
      {/* Session picker — plain filter row above the monitor, not boxed. */}
      <div className="flex flex-wrap gap-4">
        <div className="flex w-full flex-col gap-1.5 sm:w-72">
          <label
            htmlFor="officer-event"
            className="text-xs font-medium text-muted-foreground"
          >
            Event
          </label>
          <Select
            items={eventItems}
            value={hasActiveEventSelection ? selectedEventId : ''}
            onValueChange={(v) => {
              setSelectedEventId(v ?? '');
              setIsPaused(false);
            }}
            disabled={loadingEvents}
          >
            <SelectTrigger id="officer-event" className="w-full">
              <SelectValue
                placeholder={
                  loadingEvents ? 'Loading events…' : 'Choose an event'
                }
              />
            </SelectTrigger>
            <SelectContent>
              {availableEvents.map((event) => (
                <SelectItem key={event.eventId} value={String(event.eventId)}>
                  {event.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex w-full flex-col gap-1.5 sm:w-96">
          <label
            htmlFor="officer-session"
            className="text-xs font-medium text-muted-foreground"
          >
            Attendance session
          </label>
          <Select
            items={sessionItems}
            value={hasActiveSessionSelection ? selectedAttendanceId : ''}
            onValueChange={(v) => {
              setSelectedAttendanceId(v ?? '');
              setIsPaused(false);
            }}
            disabled={!hasActiveEventSelection || loadingSessions}
          >
            <SelectTrigger id="officer-session" className="w-full">
              <SelectValue
                placeholder={
                  !selectedEventId
                    ? 'Select an event first'
                    : loadingSessions
                      ? 'Loading sessions…'
                      : 'Choose a session'
                }
              />
            </SelectTrigger>
            <SelectContent>
              {availableSessions.map((session) => (
                <SelectItem
                  key={session.attendanceId}
                  value={String(session.attendanceId)}
                >
                  <span className="flex items-center gap-2">
                    {session.logType?.toLowerCase().includes('out') ? (
                      <LogOut className="h-3.5 w-3.5 text-muted-foreground" />
                    ) : (
                      <LogIn className="h-3.5 w-3.5 text-muted-foreground" />
                    )}
                    {formatSessionLabel(session)}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* QR stage — the focal object. */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-semibold leading-[1.4] text-foreground">
              {hasActiveEventSelection ? selectedEvent?.title : 'Session QR'}
            </CardTitle>
            <CardDescription className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              {hasActiveSessionSelection && selectedAttendance ? (
                <>
                  <span>{selectedAttendance.title}</span>
                  <span className="flex items-center gap-1">
                    <CalendarDays className="h-3.5 w-3.5" />
                    {formatDate(selectedAttendance.date)}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {formatTime(selectedAttendance.startTime)} –{' '}
                    {formatTime(selectedAttendance.endTime)}
                  </span>
                  <Badge variant="outline">{selectedAttendance.session}</Badge>
                </>
              ) : (
                'Select an event and session to start.'
              )}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {hasOngoingSessionSelection && (
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-muted-foreground">
                  {isPaused
                    ? 'QR paused on this page only.'
                    : 'Pause hides the QR on this page only.'}
                </p>
                <Button
                  variant={isPaused ? 'default' : 'outline'}
                  size="sm"
                  onClick={handlePauseToggle}
                  aria-label={isPaused ? 'Resume QR display' : 'Pause QR display'}
                >
                  {isPaused ? (
                    <Play className="h-3.5 w-3.5" />
                  ) : (
                    <Pause className="h-3.5 w-3.5" />
                  )}
                  {isPaused ? 'Resume QR' : 'Pause QR'}
                </Button>
              </div>
            )}
            <div className="flex min-h-80 flex-col items-center justify-center rounded-xl border border-border bg-muted/40">
              {!hasActiveSessionSelection ? (
                <div className="flex flex-col items-center gap-2 px-8 py-10 text-center">
                  <QrCode className="h-8 w-8 text-muted-foreground/60" />
                  <p className="text-sm text-muted-foreground">
                    Select an event and session to display the QR code.
                  </p>
                </div>
              ) : upcomingSelectedSession ? (
                <div className="flex flex-col items-center gap-2 px-8 py-10 text-center">
                  <Clock className="h-8 w-8 text-muted-foreground/60" />
                  <p className="text-sm font-medium text-foreground">
                    Starts at {formatTime(upcomingSelectedSession.startTime)} on{' '}
                    {formatDate(upcomingSelectedSession.date)}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    The QR code appears here once the session starts. Students
                    cannot scan before then.
                  </p>
                </div>
              ) : isPaused ? (
                <div className="flex flex-col items-center gap-2 px-8 py-10 text-center">
                  <QrCode className="h-8 w-8 text-muted-foreground/60" />
                  <p className="text-sm font-medium text-foreground">
                    QR display paused
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Any QR already issued remains subject to its normal expiry
                    and this session’s time window.
                  </p>
                </div>
              ) : loadingQr ? (
                <div className="flex flex-col items-center gap-2 px-8 py-10 text-center">
                  <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground/60" />
                  <p className="text-sm text-muted-foreground">Generating QR code…</p>
                </div>
              ) : qrSrc ? (
                <div className="flex w-full flex-col items-center gap-3 px-6 py-6">
                  <img
                    src={qrSrc}
                    alt="Session attendance QR code"
                    className="h-64 w-64 rounded-lg border border-border bg-popover object-contain"
                  />
                  <div className="flex w-full max-w-64 flex-col gap-1.5">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <RefreshCw className="h-3.5 w-3.5" />
                        Refreshes in {countdown}s
                      </span>
                      <span className="tabular-nums">
                        {qr?.refreshInSeconds ?? 0}s cycle
                      </span>
                    </div>
                    <div
                      className="h-1 w-full overflow-hidden rounded-full bg-muted"
                      role="progressbar"
                      aria-label="Time until the QR code rotates"
                      aria-valuenow={countdown}
                      aria-valuemin={0}
                      aria-valuemax={qr?.refreshInSeconds ?? 0}
                    >
                      <div
                        className="h-full rounded-full bg-primary transition-[width] duration-1000 ease-linear motion-reduce:transition-none"
                        style={{ width: `${rotationRatio * 100}%` }}
                      />
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleManualRefresh}
                  >
                    Refresh now
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2 px-8 py-10 text-center">
                  <QrCode className="h-8 w-8 text-muted-foreground/60" />
                  <p className="text-sm text-muted-foreground">QR code unavailable.</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Scan feed — dense, glanceable, live. */}
        <Card className="flex flex-col">
          <CardHeader className="flex-row items-center justify-between gap-2">
            <div>
              <CardTitle className="text-lg font-semibold leading-[1.4] text-foreground">Scans</CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Students who scanned this session
              </CardDescription>
            </div>
            <Badge variant="secondary" className="tabular-nums">
              {hasActiveSessionSelection ? scanHistory.length : 0}
            </Badge>
          </CardHeader>
          <CardContent className="flex-1">
            {!hasActiveSessionSelection || scanHistory.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-16 text-center">
                <QrCode className="h-8 w-8 text-muted-foreground/60" />
                <p className="text-sm font-medium text-foreground">No scans yet</p>
                <p className="text-xs text-muted-foreground">
                  Students appear here as they scan the QR.
                </p>
              </div>
            ) : (
              <ul
                role="log"
                aria-label="Attendance scan feed"
                className="max-h-105 divide-y divide-border overflow-y-auto"
              >
                {scanHistory.map((record) => (
                  <li
                    key={record.recordID}
                    className="flex items-center justify-between gap-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">
                        {record.fullName}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {record.schoolStudentID}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <StatusBadge status={record.status} />
                      <span className="text-[11px] tabular-nums text-muted-foreground/60">
                        {formatTime(record.timestamp)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
