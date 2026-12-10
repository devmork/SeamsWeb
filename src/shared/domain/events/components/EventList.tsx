import { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  CalendarDays,
  Layers,
  Pencil,
  Trash2,
  Loader2,
  ChevronDown,
  ChevronUp,
  Clock,
  LogIn,
  LogOut,
  Search,
  FolderOpen,
} from 'lucide-react';
import { toast } from 'sonner';
import { useQuery } from '@tanstack/react-query';
import { activeProgramsQuery } from '@/features/super-admin/programs-year-levels';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import type { Event, EventFormData } from '@/shared/domain/events/event.type';
import {
  formatSessionDate as formatDate,
  formatTimeOfDay as formatTime,
  sessionInstantMs,
} from '@/shared/domain/attendances/session-time';
import {
  getAllEvents,
  createEvent,
  updateEvent,
  deleteEvent,
} from '@/shared/domain/events/services/EventService';
import EventDialog from './EventDialog';
import AttendanceDialog from '@/shared/domain/attendances/components/AttendanceDialog';
import type {
  Attendance,
  AttendanceFormData,
} from '@/shared/domain/attendances/attendance.type';
import attendanceService from '@/shared/domain/attendances/services/AttendanceService';

/**
 * Temporal status of a session, mirroring the Upcoming/Ongoing labels on the
 * student attendance page. `Ended` is the admin-side analogue of a past
 * window (the student page shows Present/Absent marks instead). Events carry
 * no dates or status of their own — only sessions do.
 */
type TemporalStatus = 'upcoming' | 'ongoing' | 'ended';

function getSessionStatus(
  att: Pick<Attendance, 'date' | 'startTime' | 'endTime'>,
  now: number,
): TemporalStatus | null {
  const start = sessionInstantMs(att.date, att.startTime);
  const end = sessionInstantMs(att.date, att.endTime);
  if (Number.isNaN(start) || Number.isNaN(end)) return null;
  if (now < start) return 'upcoming';
  if (now < end) return 'ongoing';
  return 'ended';
}

/** Badge classes match `sessionVisual` in the student attendance page. */
function statusBadgeClass(status: TemporalStatus): string {
  switch (status) {
    case 'upcoming':
      return 'bg-orange-50 text-orange-700 hover:bg-orange-50 border-orange-500/30';
    case 'ongoing':
      return 'bg-sky-50 text-sky-700 hover:bg-sky-50 border-sky-500/30';
    case 'ended':
      return 'bg-muted text-muted-foreground hover:bg-muted border-border';
  }
}

/** Display abbreviation for header chips: significant-word initials (BSIT). */
function abbreviateProgram(name: string): string {
  const trimmed = name.trim();
  const words = trimmed.split(/\s+/).filter(Boolean);
  if (words.length <= 1) return trimmed;
  const stopWords = new Set(['of', 'in', 'and', 'the', 'for', 'a', 'an']);
  const initials = words
    .filter((w) => !stopWords.has(w.toLowerCase()))
    .map((w) => w.replace(/[^A-Za-z]/g, '').charAt(0).toUpperCase())
    .filter(Boolean)
    .join('');
  return initials.length >= 2 ? initials : trimmed;
}

const STATUS_LABEL: Record<TemporalStatus, string> = {
  upcoming: 'Upcoming',
  ongoing: 'Ongoing',
  ended: 'Ended',
};

export default function EventList() {
  const [events, setEvents] = useState<Event[]>([]);
  const [attendanceMap, setAttendanceMap] = useState<
    Record<number, Attendance[]>
  >({});
  const [expandedIds, setExpandedIds] = useState<Set<number>>(new Set());
  const [loadingSessionsFor, setLoadingSessionsFor] = useState<number | null>(
    null,
  );
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Re-evaluated every minute so Upcoming → Ongoing → Ended flips live.
  const [now, setNow] = useState(() => Date.now());
  // Program names for header chips; deactivated saved programs keep the #id
  // fallback (the API carries ids only), matching the event dialog.
  const { data: activePrograms } = useQuery(activeProgramsQuery);
  const programLabel = useMemo(() => {
    const byId = new Map(
      (activePrograms ?? []).map((p) => [p.programId, p.name]),
    );
    return (id: number) => {
      const name = byId.get(id);
      return name ? abbreviateProgram(name) : `#${id}`;
    };
  }, [activePrograms]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  // Event dialog state
  const [eventDialog, setEventDialog] = useState<{
    open: boolean;
    mode: 'create' | 'edit';
    event: Event | null;
  }>({ open: false, mode: 'create', event: null });

  // Attendance dialog state
  const [attDialog, setAttDialog] = useState<{
    open: boolean;
    mode: 'create' | 'edit';
    attendance: Attendance | null;
    eventId: number | null;
  }>({ open: false, mode: 'create', attendance: null, eventId: null });

  // Delete confirm state
  const [deletingEventId, setDeletingEventId] = useState<number | null>(null);
  const [deletingAttId, setDeletingAttId] = useState<number | null>(null);

  useEffect(() => {
    loadEvents();
  }, []);

  const loadEvents = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getAllEvents();
      setEvents(data);
    } catch {
      setError('Failed to load events. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const toggleExpand = async (eventId: number) => {
    const next = new Set(expandedIds);
    if (next.has(eventId)) {
      next.delete(eventId);
      setExpandedIds(next);
      return;
    }
    next.add(eventId);
    setExpandedIds(next);

    // Only fetch if not yet loaded
    if (!attendanceMap[eventId]) {
      setLoadingSessionsFor(eventId);
      try {
        const sessions =
          await attendanceService.getAttendanceByEventId(eventId);
        setAttendanceMap((prev) => ({ ...prev, [eventId]: sessions }));
      } catch {
        toast.error('Failed to load sessions.');
      } finally {
        setLoadingSessionsFor(null);
      }
    }
  };

  // ── Event CRUD ──────────────────────────────────────────────────────────────
  const handleCreateEvent = async (data: EventFormData) => {
    try {
      await createEvent(data);
      await loadEvents();
      setEventDialog({ open: false, mode: 'create', event: null });
      toast.success('Event Created', {
        description: `"${data.title}" has been added.`,
      });
    } catch {
      toast.error('Failed to create event. Please try again.');
    }
  };

  const handleEditEvent = async (data: EventFormData) => {
    if (!eventDialog.event) return;
    const { eventId } = eventDialog.event;
    try {
      await updateEvent(eventId, data);
      setEvents((prev) =>
        prev.map((e) => (e.eventId === eventId ? { ...e, ...data } : e)),
      );
      setEventDialog({ open: false, mode: 'create', event: null });
      toast.success('Event Updated', {
        description: `"${data.title}" has been updated.`,
      });
    } catch {
      toast.error('Failed to update event. Please try again.');
    }
  };

  const handleDeleteEvent = async (event: Event) => {
    setDeletingEventId(event.eventId);
    try {
      await deleteEvent(event.eventId);
      setEvents((prev) => prev.filter((e) => e.eventId !== event.eventId));
      setExpandedIds((prev) => {
        const n = new Set(prev);
        n.delete(event.eventId);
        return n;
      });
      toast.success('Event Deleted', {
        description: `"${event.title}" has been removed.`,
      });
    } catch {
      toast.error('Failed to delete event. Please try again.');
    } finally {
      setDeletingEventId(null);
    }
  };

  // ── Attendance CRUD ─────────────────────────────────────────────────────────
  const handleCreateAttendance = async (data: AttendanceFormData) => {
    if (!attDialog.eventId) return;
    const eventId = attDialog.eventId;
    try {
      const created = await attendanceService.createAttendance(eventId, data);
      setAttendanceMap((prev) => ({
        ...prev,
        [eventId]: [...(prev[eventId] ?? []), created],
      }));
      setAttDialog({
        open: false,
        mode: 'create',
        attendance: null,
        eventId: null,
      });
      toast.success('Session Added', {
        description: `"${data.title}" has been added.`,
      });
    } catch {
      toast.error('Failed to add session. Please try again.');
    }
  };

  const handleEditAttendance = async (data: AttendanceFormData) => {
    if (!attDialog.attendance) return;
    const { attendanceId, eventId } = attDialog.attendance;
    try {
      await attendanceService.updateAttendance(attendanceId, data);
      setAttendanceMap((prev) => ({
        ...prev,
        [eventId]: (prev[eventId] ?? []).map((a) =>
          a.attendanceId === attendanceId ? { ...a, ...data } : a,
        ),
      }));
      setAttDialog({
        open: false,
        mode: 'create',
        attendance: null,
        eventId: null,
      });
      toast.success('Session Updated', {
        description: `"${data.title}" has been updated.`,
      });
    } catch {
      toast.error('Failed to update session. Please try again.');
    }
  };

  const handleDeleteAttendance = async (att: Attendance) => {
    setDeletingAttId(att.attendanceId);
    try {
      await attendanceService.deleteAttendance(att.attendanceId);
      setAttendanceMap((prev) => ({
        ...prev,
        [att.eventId]: (prev[att.eventId] ?? []).filter(
          (a) => a.attendanceId !== att.attendanceId,
        ),
      }));
      toast.success('Session Removed');
    } catch {
      toast.error('Failed to delete session. Please try again.');
    } finally {
      setDeletingAttId(null);
    }
  };

  // ── Filter ──────────────────────────────────────────────────────────────────
  const filtered = events.filter((e) =>
    e.title?.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="flex-1 min-w-0">
      <div className="pb-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          {/* Search on the LEFT */}
          <div className="relative flex-1 max-w-md">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              placeholder="Search events..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Create Event Button on the RIGHT */}
          <Button
            onClick={() =>
              setEventDialog({ open: true, mode: 'create', event: null })
            }
            className="flex items-center gap-2"
          >
            <Plus size={18} />
            Create Event
          </Button>
        </div>
      </div>

      {/* States */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-24">
          <Loader2 size={28} className="text-muted-foreground/60 animate-spin mb-3" />
          <p className="text-sm text-muted-foreground">Loading events…</p>
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <p className="text-sm text-destructive mb-3">{error}</p>
          <Button variant="outline" size="sm" onClick={loadEvents}>
            Try again
          </Button>
        </div>
      ) : events.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
            <CalendarDays size={28} className="text-primary" />
          </div>
          <h3 className="text-lg font-semibold text-foreground mb-1">
            No events yet
          </h3>
          <p className="text-sm text-muted-foreground max-w-sm mb-4">
            Create your first event to start managing SSG attendance sessions.
          </p>
          <Button
            onClick={() =>
              setEventDialog({ open: true, mode: 'create', event: null })
            }
            className="bg-primary hover:bg-primary/90 text-white flex items-center gap-1.5"
          >
            <Plus size={14} />
            Create Event
          </Button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <Search size={36} className="text-muted-foreground/60 mb-3" />
          <p className="text-muted-foreground">No events match your search.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map((event) => {
            const isExpanded = expandedIds.has(event.eventId);
            const sessions = attendanceMap[event.eventId] ?? [];
            const sessionCount = attendanceMap[event.eventId]
              ? sessions.length
              : event.sessionCount;
            const isLoadingSessions = loadingSessionsFor === event.eventId;
            const isDeletingEvent = deletingEventId === event.eventId;

            return (
              <Card
                key={event.eventId}
                className="overflow-hidden border border-border shadow-sm"
              >
                {/* Event row */}
                <CardContent className="p-0">
                  <div
                    className="flex items-center gap-3 px-4 py-4 cursor-pointer hover:bg-muted transition-colors"
                    onClick={() => toggleExpand(event.eventId)}
                  >
                    {/* Folder icon */}
                    <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center shrink-0">
                      <FolderOpen size={18} className="text-primary" />
                    </div>

                    {/* Title + meta */}
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-foreground truncate">
                        {event.title}
                      </p>
                      <div className="mt-1 flex flex-col gap-1 text-xs">
                        <p className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-2">
                          <span className="shrink-0 sm:w-24 text-muted-foreground">
                            Sessions
                          </span>
                          <span className="flex min-w-0 flex-1 items-center gap-1 font-medium text-foreground">
                            <Layers size={11} />
                            {sessionCount !== undefined
                              ? `${sessionCount} session${sessionCount !== 1 ? 's' : ''}`
                              : '—'}
                          </span>
                        </p>
                        <p className="flex flex-col gap-0.5 sm:flex-row sm:items-start sm:gap-2">
                          <span className="shrink-0 sm:w-24 pt-0.5 text-muted-foreground">
                            Programs
                          </span>
                          <span className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
                            {(event.targetPrograms ?? []).length === 0 ? (
                              <Badge
                                variant="outline"
                                className="border-dashed text-[11px] font-medium text-muted-foreground"
                              >
                                All programs
                              </Badge>
                            ) : (
                              (event.targetPrograms ?? []).map((id) => (
                                <Badge
                                  key={`program-${id}`}
                                  variant="secondary"
                                  className="text-[11px] font-medium"
                                >
                                  {programLabel(id)}
                                </Badge>
                              ))
                            )}
                          </span>
                        </p>
                        <p className="flex flex-col gap-0.5 sm:flex-row sm:items-start sm:gap-2">
                          <span className="shrink-0 sm:w-24 pt-0.5 text-muted-foreground">
                            Year Level
                          </span>
                          <span className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
                            {(event.targetYearLevels ?? []).length === 0 ? (
                              <Badge
                                variant="outline"
                                className="border-dashed text-[11px] font-medium text-muted-foreground"
                              >
                                All year levels
                              </Badge>
                            ) : (
                              (event.targetYearLevels ?? []).map((id, i) => (
                                <Badge
                                  key={`year-${id}`}
                                  variant="outline"
                                  className="text-[11px] font-medium"
                                >
                                  {event.targetYearLevelNames?.[i] ?? `#${id}`}
                                </Badge>
                              ))
                            )}
                          </span>
                        </p>
                      </div>
                    </div>

                    {/* Actions */}
                    <div
                      className="flex items-center gap-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-muted-foreground/60 hover:text-foreground/70"
                        onClick={() =>
                          setEventDialog({ open: true, mode: 'edit', event })
                        }
                      >
                        <Pencil size={14} />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        disabled={isDeletingEvent}
                        className="h-8 w-8 text-muted-foreground/60 hover:text-destructive"
                        onClick={() => handleDeleteEvent(event)}
                      >
                        {isDeletingEvent ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : (
                          <Trash2 size={14} />
                        )}
                      </Button>
                      <Separator orientation="vertical" className="h-5 mx-1" />
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-muted-foreground/60"
                        onClick={() => toggleExpand(event.eventId)}
                      >
                        {isExpanded ? (
                          <ChevronUp size={16} />
                        ) : (
                          <ChevronDown size={16} />
                        )}
                      </Button>
                    </div>
                  </div>

                  {/* Expanded sessions */}
                  {isExpanded && (
                    <div className="border-t border-border bg-muted/50 px-4 py-3 flex flex-col gap-2">
                      {isLoadingSessions ? (
                        <div className="flex items-center justify-center py-6">
                          <Loader2
                            size={20}
                            className="animate-spin text-muted-foreground/60"
                          />
                        </div>
                      ) : sessions.length === 0 ? (
                        <div className="text-center py-4 text-sm text-muted-foreground/60">
                          No sessions yet. Add one below.
                        </div>
                      ) : (
                        sessions.map((att) => {
                          const isDeletingAtt =
                            deletingAttId === att.attendanceId;
                          const isSignIn = att.logType === 'Sign In';
                          const sessionStatus = getSessionStatus(att, now);
                          return (
                            <div
                              key={att.attendanceId}
                              className="bg-popover border border-border rounded-lg px-4 py-3 flex items-center gap-3"
                            >
                              {/* Log type icon */}
                              <div
                                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                                  isSignIn ? 'bg-emerald-50' : 'bg-orange-50'
                                }`}
                              >
                                {isSignIn ? (
                                  <LogIn size={15} className="text-emerald-700" />
                                ) : (
                                  <LogOut
                                    size={15}
                                    className="text-orange-700"
                                  />
                                )}
                              </div>

                              {/* Session info */}
                              <div className="flex-1 min-w-0">
                                <p className="font-medium text-sm text-foreground truncate">
                                  {att.title}
                                </p>
                                <div className="flex flex-wrap items-center gap-2 mt-0.5">
                                  <Badge
                                    className={`text-xs px-1.5 py-0 ${
                                      isSignIn
                                        ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-50'
                                        : 'bg-orange-50 text-orange-700 hover:bg-orange-50'
                                    }`}
                                  >
                                    {att.logType}
                                  </Badge>
                                  <span className="text-xs text-muted-foreground/60 flex items-center gap-1">
                                    <Clock size={11} />
                                    {att.session}
                                  </span>
                                  <span className="text-xs text-muted-foreground/60 flex items-center gap-1">
                                    <CalendarDays size={11} />
                                    {formatDate(att.date)}
                                  </span>
                                  <span className="text-xs text-muted-foreground/60 flex items-center gap-1">
                                    <Clock size={11} />
                                    {formatTime(att.startTime)} –{' '}
                                    {formatTime(att.endTime)}
                                  </span>
                                </div>
                              </div>

                              {/* Session status + actions */}
                              <div className="flex items-center gap-2 shrink-0">
                                {sessionStatus && (
                                  <Badge
                                    className={`${statusBadgeClass(sessionStatus)} shrink-0`}
                                  >
                                    {STATUS_LABEL[sessionStatus]}
                                  </Badge>
                                )}
                                <div className="flex items-center gap-1">
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-7 w-7 text-muted-foreground/60 hover:text-foreground/70"
                                  onClick={() =>
                                    setAttDialog({
                                      open: true,
                                      mode: 'edit',
                                      attendance: att,
                                      eventId: att.eventId,
                                    })
                                  }
                                >
                                  <Pencil size={13} />
                                </Button>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  disabled={isDeletingAtt}
                                  className="h-7 w-7 text-muted-foreground/60 hover:text-destructive"
                                  onClick={() => handleDeleteAttendance(att)}
                                >
                                  {isDeletingAtt ? (
                                    <Loader2
                                      size={13}
                                      className="animate-spin"
                                    />
                                  ) : (
                                    <Trash2 size={13} />
                                  )}
                                </Button>
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}

                      {/* Add session button */}
                      <button
                        onClick={() =>
                          setAttDialog({
                            open: true,
                            mode: 'create',
                            attendance: null,
                            eventId: event.eventId,
                          })
                        }
                        className="w-full mt-1 border border-dashed border-border rounded-lg py-2.5 text-sm text-muted-foreground hover:border-primary/40 hover:text-primary hover:bg-muted transition-colors flex items-center justify-center gap-1.5"
                      >
                        <Plus size={14} />
                        Add Attendance Session
                      </button>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Dialogs */}
      <EventDialog
        open={eventDialog.open}
        mode={eventDialog.mode}
        event={eventDialog.event}
        onClose={() =>
          setEventDialog({ open: false, mode: 'create', event: null })
        }
        onSubmit={
          eventDialog.mode === 'create' ? handleCreateEvent : handleEditEvent
        }
      />

      <AttendanceDialog
        open={attDialog.open}
        mode={attDialog.mode}
        attendance={attDialog.attendance}
        onClose={() =>
          setAttDialog({
            open: false,
            mode: 'create',
            attendance: null,
            eventId: null,
          })
        }
        onSubmit={
          attDialog.mode === 'create'
            ? handleCreateAttendance
            : handleEditAttendance
        }
      />
    </div>
  );
}
