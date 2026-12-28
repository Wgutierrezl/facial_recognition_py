import { dateTile, formatDate, formatTime, longDate, weekStart } from '@/utils/date';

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


describe('formatTime', () => {
  it.each([
    ['00:15', '00:15', '12:15 a. m.'],
    ['08:05', '08:05', '8:05 a. m.'],
    ['12:00', '12:00', '12:00 p. m.'],
    ['17:30', '17:30', '5:30 p. m.'],
    ['23:59:59', '23:59', '11:59 p. m.'],
    ['08:05:42', '08:05', '8:05 a. m.'],
  ])('formats %s as %s (24h) and %s (12h)', (time, h24, h12) => {
    expect(formatTime(time, '24h')).toBe(h24);
    expect(formatTime(time, '12h')).toBe(h12);
  });

  it('formats a Date by its local hours and minutes, without seconds', () => {
    const date = new Date(2026, 11, 22, 17, 30, 45);
    expect(formatTime(date, '24h')).toBe('17:30');
    expect(formatTime(date, '12h')).toBe('5:30 p. m.');
    expect(formatTime(new Date(2026, 11, 22, 0, 5), '12h')).toBe('12:05 a. m.');
    expect(formatTime(new Date(2026, 11, 22, 0, 5), '24h')).toBe('00:05');
  });
});
