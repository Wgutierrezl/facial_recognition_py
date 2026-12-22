import { dateTile, formatDate, longDate, shortTime, weekStart } from '@/utils/date';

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

describe('longDate', () => {
  it('spells the weekday, day and month in Spanish, capitalized', () => {
    expect(longDate(new Date(2026, 11, 21, 10))).toBe('Lunes 21 de diciembre');
  });
});

describe('dateTile', () => {
  it('splits a work date into day number and upper-case short month', () => {
    expect(dateTile('2026-12-19')).toEqual({ day: '19', month: 'DIC' });
  });

  it('ignores the time part of an ISO date', () => {
    expect(dateTile('2026-01-05T23:30:00Z')).toEqual({ day: '5', month: 'ENE' });
  });
});

describe('shortTime', () => {
  it('drops the seconds of a time', () => {
    expect(shortTime('08:01:30')).toBe('08:01');
  });

  it('keeps a time that has no seconds', () => {
    expect(shortTime('17:05')).toBe('17:05');
  });
});
