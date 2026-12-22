// Formats a `YYYY-MM-DD` (or ISO) date as e.g. "lun, 21 dic 2026".
// The date is built from its parts so it stays on the same day in every time zone.
export function formatDate(dateStr: string): string {
  const dateOnly = dateStr.split('T')[0];
  const [year, month, day] = dateOnly.split('-');

  const date = new Date(Number(year), Number(month) - 1, Number(day));

  return date.toLocaleDateString('es-ES', {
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
