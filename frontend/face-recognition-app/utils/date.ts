import type { TimeFormat } from '@/functions/models/settings';

export type { TimeFormat };

// Formats a `YYYY-MM-DD` (or ISO) date as e.g. "lun, 21 dic 2026".
// The date is built from its parts so it stays on the same day in every time zone.
export function formatDate(dateStr: string): string {
  return localDay(dateStr).toLocaleDateString('es-ES', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

// Midnight of the Sunday that starts the week of `now`.
export function weekStart(now: Date = new Date()): Date {
  const start = new Date(now);
  start.setDate(now.getDate() - now.getDay());
  start.setHours(0, 0, 0, 0);
  return start;
}

// Builds a local date from a `YYYY-MM-DD` (or ISO) string, on the same day in every time zone.
function localDay(dateStr: string): Date {
  const [year, month, day] = dateStr.split('T')[0].split('-');
  return new Date(Number(year), Number(month) - 1, Number(day));
}

// Long Spanish date for the dashboard header, e.g. "Lunes 21 de diciembre".
export function longDate(date: Date): string {
  const weekday = date.toLocaleDateString('es-ES', { weekday: 'long' });
  const month = date.toLocaleDateString('es-ES', { month: 'long' });
  return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)} ${date.getDate()} de ${month}`;
}

// Day number and upper-case three-letter month of a work date, e.g. { day: '19', month: 'DIC' }.
export function dateTile(dateStr: string): { day: string; month: string } {
  const date = localDay(dateStr);
  const month = date.toLocaleDateString('es-ES', { month: 'short' }).replace('.', '');
  return { day: String(date.getDate()), month: month.slice(0, 3).toUpperCase() };
}


// Time of day without seconds in the organization format: "24h" -> "08:05", "17:30";
// "12h" -> "8:05 a. m.", "5:30 p. m.", "12:00 p. m.", "12:15 a. m.".
// Accepts a "HH:MM[:SS]" time or a Date (its local hours and minutes).
export function formatTime(time: string | Date, format: TimeFormat): string {
  const [hours, minutes] =
    typeof time === 'string'
      ? time.split(':').map(Number)
      : [time.getHours(), time.getMinutes()];
  const mm = String(minutes).padStart(2, '0');
  if (format === '12h') {
    const suffix = hours < 12 ? 'a. m.' : 'p. m.';
    return `${hours % 12 || 12}:${mm} ${suffix}`;
  }
  return `${String(hours).padStart(2, '0')}:${mm}`;
}
