import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ResponsiveTable } from '@/shared/components/ResponsiveTable';
import { attendanceRecordService } from '@/features/department-officer/scan/services/AttendanceRecordService';
import type { AttendanceRecordResponse } from '@/features/department-officer/scan/attendance-record.types';
import { attendanceService } from '@/shared/domain/attendances';
import type { Attendance } from '@/shared/domain/attendances';

// Canonical record statuses: 0 = Absent, 1 = Present. There is no Late state.
const STATUS_LABEL: Record<number, string> = {
  0: 'Absent',
  1: 'Present',
};

function formatTime(timestamp: string): string {
  return new Date(timestamp).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatDate(timestamp: string): string {
  return new Date(timestamp).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export default function ScanLogTab() {
  const [records, setRecords] = useState<AttendanceRecordResponse[]>([]);
  const [sessions, setSessions] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const [recs, list] = await Promise.all([
          attendanceRecordService.getAll(),
          attendanceService.getAllAttendance(),
        ]);
        setRecords(recs);
        setSessions(list);
      } catch {
        setError('Unable to load attendance reports.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const sessionTitle = (attendanceId: number): string =>
    sessions.find((a) => a.attendanceId === attendanceId)?.title ?? '—';

  const ordered = [...records].sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  const filtered = ordered.filter((record) => {
    const q = query.trim().toLowerCase();
    return (
      !q ||
      record.fullName.toLowerCase().includes(q) ||
      sessionTitle(record.attendanceID).toLowerCase().includes(q) ||
      (STATUS_LABEL[record.status] ?? '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="relative w-full sm:w-72">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground/60" />
        <Input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by student or session…"
          aria-label="Search attendance records"
          className="pl-9"
        />
      </div>

      {error ? (
        <Card>
          <CardContent className="py-12 text-center text-destructive">{error}</CardContent>
        </Card>
      ) : loading ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">Loading…</CardContent>
        </Card>
      ) : ordered.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            No attendance records yet.
          </CardContent>
        </Card>
      ) : (
        <ResponsiveTable
          ariaLabel="Attendance records"
          items={filtered}
          rowKey={(record) => record.recordID}
          minWidth="640px"
          emptyState={
            <Card>
              <CardContent className="px-6 py-12 text-center text-sm text-muted-foreground">
                No records match your search.
              </CardContent>
            </Card>
          }
          pagination={
            <p className="text-right text-xs text-muted-foreground/60">
              {filtered.length} record{filtered.length !== 1 ? 's' : ''}
              {query.trim() ? ` of ${records.length}` : ''}
            </p>
          }
          columns={[
            {
              id: 'session',
              header: 'Session',
              cell: (record) => sessionTitle(record.attendanceID),
            },
            {
              id: 'student',
              header: 'Student',
              primary: true,
              cell: (record) => (
                <span className="font-medium text-foreground">
                  {record.fullName}
                </span>
              ),
            },
            {
              id: 'status',
              header: 'Status',
              cell: (record) => STATUS_LABEL[record.status] ?? record.status,
            },
            {
              id: 'time',
              header: 'Time',
              className: 'text-right text-xs text-muted-foreground',
              headerClassName: 'text-right',
              cell: (record) =>
                `${formatDate(record.timestamp)} · ${formatTime(record.timestamp)}`,
            },
          ]}
        />
      )}
    </div>
  );
}
