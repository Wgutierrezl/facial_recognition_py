import { formatDate, weekStart } from '@/utils/date';

describe('formatDate', () => {
  it('formats a work date in Spanish on the same calendar day', () => {
    expect(formatDate('2026-12-23')).toBe(
      new Date(2026, 11, 23).toLocaleDateString('es-ES', {
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    );
  });

  it('ignores the time part of an ISO date', () => {
    expect(formatDate('2026-12-23T23:30:00Z')).toBe(formatDate('2026-12-23'));
  });
});

describe('weekStart', () => {
  it('returns midnight of the previous Sunday', () => {
    const start = weekStart(new Date(2026, 11, 23, 15, 45)); // Wednesday

    expect(start).toEqual(new Date(2026, 11, 20, 0, 0, 0, 0));
  });

  it('returns the same day at midnight on a Sunday', () => {
    expect(weekStart(new Date(2026, 11, 20, 9))).toEqual(new Date(2026, 11, 20));
  });
});
