/**
 * Session date/time values are Philippine Time (Asia/Manila, fixed UTC+08:00)
 * calendar values: `date` is "yyyy-MM-dd" and `startTime`/`endTime` are
 * times-of-day ("HH:mm" or "HH:mm:ss"). They are formatted as written —
 * never converted through the viewer's timezone — while instants for
 * comparisons are built with the +08:00 offset so they are correct on any
 * device. Legacy full ISO datetimes from older API responses still parse.
 */

/** Epoch ms for a session date + time-of-day in Philippine Time. NaN when unparseable. */
export function sessionInstantMs(date: string, time: string): number {
  const day = (date ?? '').split('T')[0];
  if (!day || !time) return Number.NaN;
  const timeOfDay = time.includes('T') ? time.split('T')[1] : time;
  const normalised = /^\d{2}:\d{2}$/.test(timeOfDay)
    ? `${timeOfDay}:00`
    : timeOfDay;
  return Date.parse(`${day}T${normalised}+08:00`);
}

/** "2026-12-10" → "Dec 10, 2026" in local calendar terms (no UTC shift). */
export function formatSessionDate(
  date: string,
  options?: Intl.DateTimeFormatOptions,
): string {
  if (!date) return '';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(date);
  const parsed = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : new Date(date);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toLocaleDateString(
    'en-US',
    options ?? { month: 'short', day: 'numeric', year: 'numeric' },
  );
}

/** "09:00:00" / "09:00" → "9:00 AM" as written, without timezone conversion. */
export function formatTimeOfDay(time: string): string {
  if (!time) return '';
  if (time.includes('T')) {
    const date = new Date(time);
    return Number.isNaN(date.getTime())
      ? ''
      : date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  }
  const match = /^(\d{1,2}):(\d{2})/.exec(time);
  if (!match) return time;
  const hour24 = Number(match[1]);
  const suffix = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:${match[2]} ${suffix}`;
}
