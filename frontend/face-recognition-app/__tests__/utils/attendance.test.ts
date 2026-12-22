import {
  attendanceStats,
  dateKey,
  periodRange,
  shortTime,
  todayStats,
  filterAttendances,
  filterHistory,
  sortByDateDesc,
  sumHours,
} from '@/utils/attendance';
import { AttendanceResponse } from '@/functions/models/attendance';

function attendance(
  id: number,
  workDate: string,
  hours: number | null,
  { placeId = 1, areaId = 1, userId = 'u1' } = {}
): AttendanceResponse {
  return {
    id,
    user: { user_id: userId, name: 'Ana', area: { id: areaId, name: 'IT' } },
    place: { id: placeId, name: 'HQ' },
    work_date: workDate,
    entry_time: '08:00:00',
    exit_time: hours ? '17:00:00' : null,
    total_hours: hours,
    face_verified: 'yes',
  } as AttendanceResponse;
}

// Wednesday, mid-day. `new Date('YYYY-MM-DD')` is UTC midnight, so the fixtures avoid
// the first day of a month and the Sunday that starts the week.
const now = new Date(2026, 11, 23, 12);
const ids = (list: AttendanceResponse[]) => list.map((a) => a.id);

describe('sortByDateDesc', () => {
  it('puts the newest work day first without touching the input', () => {
    const input = [attendance(1, '2026-12-01', 8), attendance(2, '2026-12-22', 8)];

    expect(ids(sortByDateDesc(input))).toEqual([2, 1]);
    expect(ids(input)).toEqual([1, 2]);
  });
});

describe('sumHours', () => {
  it('counts attendances in progress as zero', () => {
    expect(sumHours([attendance(1, '2026-12-22', 8.5), attendance(2, '2026-12-23', null)])).toBe(8.5);
  });
});

describe('filterAttendances', () => {
  const list = [
    attendance(1, '2026-12-01', 8, { placeId: 1, areaId: 1, userId: 'u1' }),
    attendance(2, '2026-12-10', 8, { placeId: 2, areaId: 1, userId: 'u2' }),
    attendance(3, '2026-12-20', 8, { placeId: 2, areaId: 3, userId: 'u2' }),
  ];

  it('keeps everything, newest first, without filters', () => {
    expect(ids(filterAttendances(list, {}))).toEqual([3, 2, 1]);
  });

  it('puts the latest entry first within the same day', () => {
    const sameDay = [
      { ...attendance(1, '2026-12-20', 8), entry_time: '07:30:00' },
      { ...attendance(2, '2026-12-20', 8), entry_time: '09:15:00' },
      attendance(3, '2026-12-01', 8),
    ];

    expect(ids(filterAttendances(sameDay, {}))).toEqual([2, 1, 3]);
  });

  it('filters by place, area and employee', () => {
    expect(ids(filterAttendances(list, { placeId: 2 }))).toEqual([3, 2]);
    expect(ids(filterAttendances(list, { areaId: 1 }))).toEqual([2, 1]);
    expect(ids(filterAttendances(list, { userId: 'u1' }))).toEqual([1]);
    expect(ids(filterAttendances(list, { placeId: 2, areaId: 1 }))).toEqual([2]);
  });

  it('filters by an inclusive date range', () => {
    expect(ids(filterAttendances(list, { startDate: '2026-12-10' }))).toEqual([3, 2]);
    expect(ids(filterAttendances(list, { endDate: '2026-12-10' }))).toEqual([2, 1]);
    expect(ids(filterAttendances(list, { startDate: '2026-12-02', endDate: '2026-12-19' }))).toEqual([2]);
  });
});

describe('filterHistory', () => {
  const list = [
    attendance(1, '2026-12-01', 8),
    attendance(2, '2026-12-21', 8),
    attendance(3, '2026-12-22', null),
  ];

  it('keeps everything for "all"', () => {
    expect(ids(filterHistory(list, 'all', '', '', now))).toEqual([3, 2, 1]);
  });

  it('keeps the current week for "thisWeek"', () => {
    expect(ids(filterHistory(list, 'thisWeek', '', '', now))).toEqual([3, 2]);
  });

  it('applies a custom range only when both dates are set', () => {
    expect(ids(filterHistory(list, 'custom', '2026-12-01', '2026-12-21', now))).toEqual([2, 1]);
    expect(ids(filterHistory(list, 'custom', '2026-12-21', '', now))).toEqual([3, 2, 1]);
  });
});

describe('attendanceStats', () => {
  it('sums all, this week and this month hours with one decimal', () => {
    const list = [
      attendance(1, '2026-11-30', 4),
      attendance(2, '2026-12-02', 8.25),
      attendance(3, '2026-12-21', 7.5),
      attendance(4, '2026-12-22', null),
    ];

    expect(attendanceStats(list, now)).toEqual({
      totalHours: '19.8',
      thisWeekHours: '7.5',
      thisMonthHours: '15.8',
      totalRecords: 4,
    });
  });
});

describe('dateKey', () => {
  it('formats the local calendar day as YYYY-MM-DD', () => {
    expect(dateKey(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05');
  });
});

describe('periodRange', () => {
  it('covers only today for "today"', () => {
    expect(periodRange('today', now)).toEqual({ startDate: '2026-12-23', endDate: '2026-12-23' });
  });

  it('covers Sunday to Saturday for "week"', () => {
    expect(periodRange('week', now)).toEqual({ startDate: '2026-12-20', endDate: '2026-12-26' });
  });

  it('covers the whole calendar month for "month"', () => {
    expect(periodRange('month', now)).toEqual({ startDate: '2026-12-01', endDate: '2026-12-31' });
  });
});

describe('shortTime', () => {
  it('drops the seconds of a HH:MM:SS time', () => {
    expect(shortTime('07:58:12')).toBe('07:58');
    expect(shortTime('07:58')).toBe('07:58');
  });
});

describe('todayStats', () => {
  it('counts today attendances, the ones still open and today hours', () => {
    const list = [
      attendance(1, '2026-12-23', 4.5),
      attendance(2, '2026-12-23', null),
      attendance(3, '2026-12-22', 8),
    ];
    expect(todayStats(list, now)).toEqual({ attendances: 2, inShift: 1, hours: '4.5' });
  });
});
