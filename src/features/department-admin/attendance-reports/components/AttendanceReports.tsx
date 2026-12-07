import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { attendanceRecordService } from '@/features/department-officer/scan/services/AttendanceRecordService';
import type { AttendanceRecordResponse } from '@/features/department-officer/scan/attendance-record.types';
import { attendanceService } from '@/shared/domain/attendances';
import type { Attendance } from '@/shared/domain/attendances';

const STATUS_LABEL: Record<number, string> = {
  1: 'Present',
  2: 'Late',
  3: 'Absent',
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

export default function AttendanceReports() {
  const [records, setRecords] = useState<AttendanceRecordResponse[]>([]);
  const [sessions, setSessions] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  return (
    <div className="flex flex-1 flex-col gap-4 py-6">
      <div>
        <h1 className="text-[28px] font-semibold leading-[1.2] tracking-[-0.5px] text-foreground">Attendance Reports</h1>
        <p className="text-sm text-muted-foreground">
          Scan history across all attendance sessions.
        </p>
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
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {records.length} record{records.length !== 1 ? 's' : ''}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-border bg-muted">
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Session
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Student
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Status
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Time
                  </th>
                </tr>
              </thead>
              <tbody>
                {ordered.map((record) => (
                  <tr key={record.recordID} className="border-b border-border last:border-0">
                    <td className="px-6 py-3 text-foreground">{sessionTitle(record.attendanceID)}</td>
                    <td className="px-6 py-3 text-foreground">{record.fullName}</td>
                    <td className="px-6 py-3 text-foreground">{STATUS_LABEL[record.status] ?? record.status}</td>
                    <td className="px-6 py-3 text-right text-xs text-muted-foreground">
                      {formatDate(record.timestamp)} · {formatTime(record.timestamp)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
