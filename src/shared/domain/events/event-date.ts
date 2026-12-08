export type EventEndDateStatus = 'active' | 'ended' | 'invalid' | null;

/**
 * Date-only event end dates stay active through the end of their local day.
 * Returns null when the date format is unrecognized and invalid when the
 * comparison cannot be made.
 */
export function getEventEndDateStatus(
  endDate: string | null | undefined,
  now: number,
): EventEndDateStatus {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(endDate ?? '');
  if (!match) return null;

  const [, year, month, day] = match;
  const endDayExclusive = new Date(
    Number(year),
    Number(month) - 1,
    Number(day) + 1,
  ).getTime();

  if (Number.isNaN(endDayExclusive)) return 'invalid';
  if (now < endDayExclusive) return 'active';
  if (now >= endDayExclusive) return 'ended';
  return 'invalid';
}
