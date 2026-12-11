import {
  formatSessionDate,
  formatTimeOfDay,
} from '@/shared/domain/attendances/session-time';
import type { AbsenceProgramGroup } from './absence-report-grouping';
import type { CountedSession } from './absence-report.types';

/**
 * The exact dataset frozen when Export is clicked. The preview dialog and
 * the downloaded PDF both render this object — never a refetch and never
 * state re-derived at download time — so what is approved on screen is
 * what lands in the file.
 */
export interface AbsenceReportExportSnapshot {
  departmentName: string | null;
  eventTitle: string | null;
  /** Selected Program names, or "All programs" when unrestricted. */
  programFilterLabel: string;
  /** Selected Year Level names, or "All year levels" when unrestricted. */
  yearLevelFilterLabel: string;
  countedSessions: CountedSession[];
  groups: AbsenceProgramGroup[];
  /** Frozen at the moment the preview opens; shared by preview, PDF, filename. */
  generatedAt: Date;
  generatedByEmail: string | null;
}

const PHILIPPINE_TIME_ZONE = 'Asia/Manila';

/** Generated date/time as an instant in Philippine Time, e.g. "Dec 11, 2026, 9:15 AM". */
export function formatPhilippineGeneratedAt(generatedAt: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: PHILIPPINE_TIME_ZONE,
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(generatedAt);
}

/** "yyyy-MM-dd" of the generated instant in Philippine Time (for the filename). */
export function philippineDateStamp(generatedAt: Date): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: PHILIPPINE_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(generatedAt);
  const byType = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${byType.year}-${byType.month}-${byType.day}`;
}

/**
 * One counted Session as shown in the provenance header of both the preview
 * and the PDF: title if any, date, start–end Philippine Time, Log Type if set.
 */
export function formatCountedSession(session: CountedSession): string {
  const parts: string[] = [];
  if (session.title) parts.push(session.title);
  parts.push(formatSessionDate(session.date));
  parts.push(
    `${formatTimeOfDay(session.startTime)}–${formatTimeOfDay(session.endTime)}`,
  );
  if (session.logType) parts.push(session.logType);
  return parts.join(' · ');
}

/** Event title made filename-safe: non-alphanumerics collapse to single hyphens, trimmed. */
export function sanitizeEventTitleForFilename(title: string | null | undefined): string {
  const sanitized = (title ?? '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '');
  return sanitized || 'event';
}

/** `attendance-report-{sanitized Event title}-{YYYY-MM-DD}.pdf` in Philippine generated date. */
export function absenceReportFilename(snapshot: AbsenceReportExportSnapshot): string {
  const title = sanitizeEventTitleForFilename(snapshot.eventTitle);
  return `attendance-report-${title}-${philippineDateStamp(snapshot.generatedAt)}.pdf`;
}
