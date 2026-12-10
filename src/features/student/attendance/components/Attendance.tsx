import { useEffect, useState } from 'react';
import {
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  FolderOpen,
  Layers,
  Loader2,
  RefreshCw,
  Timer,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  AttendanceMarkStatus,
  type EventAttendanceGroup,
} from '../attendance.type';
import { attendanceService } from '..';
import {
  formatSessionDate,
  formatTimeOfDay,
} from '@/shared/domain/attendances/session-time';

function formatDate(date: string) {
  return formatSessionDate(date, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatTime(time: string) {
  return formatTimeOfDay(time);
}

function countByStatus(
  sessions: EventAttendanceGroup['sessions'],
  status: AttendanceMarkStatus,
) {
  return sessions.filter((s) => s.status === status).length;
}

function sessionVisual(status: AttendanceMarkStatus) {
  switch (status) {
    case AttendanceMarkStatus.Present:
      return {
        icon: CheckCircle2,
        iconWrap: 'bg-emerald-50',
        iconColor: 'text-emerald-700',
        badge:
          'bg-emerald-50 text-emerald-700 hover:bg-emerald-50 border-emerald-500/30',
        label: 'Present',
      };
    case AttendanceMarkStatus.Upcoming:
      return {
        icon: Clock,
        iconWrap: 'bg-orange-50',
        iconColor: 'text-orange-700',
        badge:
          'bg-orange-50 text-orange-700 hover:bg-orange-50 border-orange-500/30',
        label: 'Upcoming',
      };
    case AttendanceMarkStatus.Ongoing:
      return {
        icon: Timer,
        iconWrap: 'bg-sky-50',
        iconColor: 'text-sky-700',
        badge:
          'bg-sky-50 text-sky-700 hover:bg-sky-50 border-sky-500/30',
        label: 'Ongoing',
      };
    default:
      return {
        icon: XCircle,
        iconWrap: 'bg-destructive/10',
        iconColor: 'text-destructive',
        badge: 'bg-destructive/10 text-destructive hover:bg-destructive/10 border-destructive/30',
        label: 'Absent',
      };
  }
}

export default function Attendance() {
  const [groups, setGroups] = useState<EventAttendanceGroup[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedIds, setExpandedIds] = useState<Set<number>>(new Set());

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await attendanceService.getMyAttendanceHistory();
      setGroups(data);
    } catch {
      setError('Failed to load your attendance history. Please try again.');
      toast.error('Failed to load your attendance history.');
    } finally {
      setIsLoading(false);
    }
  };

  const toggleExpand = (eventId: number) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(eventId)) next.delete(eventId);
      else next.add(eventId);
      return next;
    });
  };

  return (
    <div className="flex-1 min-w-0">
      {/* Page header */}
      <div className="mb-6 flex items-center justify-between rounded-xl bg-popover px-5 py-4 shadow-md ring-1 ring-border">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-lg bg-muted">
            <CalendarDays size={20} className="text-primary" />
          </div>
          <div>
            <h1 className="text-lg font-semibold leading-[1.4] text-foreground">My Attendance</h1>
            <p className="text-sm text-muted-foreground">Events &amp; session marks</p>
          </div>
        </div>
        <Button variant="outline" onClick={loadHistory} disabled={isLoading}>
          <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
          Refresh
        </Button>
      </div>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-24">
          <Loader2 size={28} className="text-muted-foreground/60 animate-spin mb-3" />
          <p className="text-sm text-muted-foreground">
            Loading your attendance history…
          </p>
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <p className="text-sm text-destructive mb-3">{error}</p>
          <Button variant="outline" size="sm" onClick={loadHistory}>
            Try again
          </Button>
        </div>
      ) : (
        <>
          {groups.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
                <FolderOpen size={28} className="text-primary" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-1">
                No events yet
              </h3>
              <p className="text-sm text-muted-foreground max-w-sm">
                Once an event is created, it will show up here.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {groups.map((group) => {
                const isExpanded = expandedIds.has(group.eventId);
                const present = countByStatus(
                  group.sessions,
                  AttendanceMarkStatus.Present,
                );
                const absent = countByStatus(
                  group.sessions,
                  AttendanceMarkStatus.Absent,
                );

                return (
                  <Card
                    key={group.eventId}
                    className="overflow-hidden border border-border shadow-sm"
                  >
                    <CardContent className="p-0">
                      <button
                        className="w-full flex items-center gap-3 px-4 py-4 hover:bg-muted transition-colors text-left"
                        onClick={() => toggleExpand(group.eventId)}
                      >
                        <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center shrink-0">
                          <FolderOpen size={18} className="text-primary" />
                        </div>

                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-foreground truncate">
                            {group.eventTitle}
                          </p>
                          <div className="flex items-center gap-3 mt-0.5 text-xs text-muted-foreground">
                            {group.departmentName && (
                              <span className="flex items-center gap-1">
                                <Building2 size={11} />
                                {group.departmentName}
                              </span>
                            )}
                            <span className="flex items-center gap-1">
                              <Layers size={11} />
                              {group.sessions.length} session
                              {group.sessions.length !== 1 ? 's' : ''}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {isExpanded ? (
                            <ChevronUp size={16} className="text-muted-foreground/60" />
                          ) : (
                            <ChevronDown size={16} className="text-muted-foreground/60" />
                          )}
                        </div>
                      </button>

                      {isExpanded && (
                        <div className="border-t border-border bg-muted/50 px-4 py-3 flex flex-col gap-2">
                          {/* This event's own present/absent counters */}
                          <div className="flex gap-2">
                            <div className="flex-1 rounded-lg border border-emerald-500/30 bg-emerald-50 px-3 py-2 text-center">
                              <p className="text-base font-semibold leading-tight text-emerald-700">
                                {present}
                              </p>
                              <p className="text-xs text-emerald-700">present</p>
                            </div>
                            <div className="flex-1 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-center">
                              <p className="text-base font-semibold leading-tight text-destructive">
                                {absent}
                              </p>
                              <p className="text-xs text-destructive">absent</p>
                            </div>
                          </div>
                          {group.sessions.length === 0 ? (
                            <div className="text-center py-4 text-sm text-muted-foreground/60">
                              No attendance sessions scheduled yet.
                            </div>
                          ) : (
                            group.sessions.map((session) => {
                              const visual = sessionVisual(session.status);
                              const Icon = visual.icon;
                              return (
                                <div
                                  key={session.recordId}
                                  className="bg-popover border border-border rounded-lg px-4 py-3 flex items-center gap-3"
                                >
                                  <div
                                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${visual.iconWrap}`}
                                  >
                                    <Icon
                                      size={15}
                                      className={visual.iconColor}
                                    />
                                  </div>

                                  <div className="flex-1 min-w-0">
                                    <p className="font-medium text-sm text-foreground truncate">
                                      {session.session}
                                    </p>
                                    <span className="text-xs text-muted-foreground/60 flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-0.5">
                                      <span className="inline-flex items-center gap-1">
                                        <CalendarDays size={11} />
                                        {formatDate(session.date)}
                                      </span>
                                      <span className="inline-flex items-center gap-1">
                                        <Clock size={11} />
                                        {formatTime(session.startTime)} –{' '}
                                        {formatTime(session.endTime)}
                                      </span>
                                    </span>
                                  </div>

                                  <Badge className={`${visual.badge} shrink-0`}>
                                    {visual.label}
                                  </Badge>
                                </div>
                              );
                            })
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
