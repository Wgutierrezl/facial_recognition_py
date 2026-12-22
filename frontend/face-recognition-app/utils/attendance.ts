import { AttendanceResponse } from '@/functions/models/attendance';
import { weekStart } from './date';

export interface AdminAttendanceFilters {
  placeId?: number;
  areaId?: number;
  userId?: string;
  // `YYYY-MM-DD`, compared as text against `work_date`.
  startDate?: string;
  endDate?: string;
}

export type HistoryRange = 'all' | 'thisWeek' | 'custom';

// Newest work day first. Returns a new array.
export function sortByDateDesc(attendances: AttendanceResponse[]): AttendanceResponse[] {
  return [...attendances].sort(
    (a, b) => new Date(b.work_date).getTime() - new Date(a.work_date).getTime()
  );
}

// Sum of the worked hours; attendances still in progress count as zero.
export function sumHours(attendances: AttendanceResponse[]): number {
  return attendances.reduce((sum, att) => sum + (att.total_hours || 0), 0);
}

// Attendances whose work day falls in the week of `now` (from Sunday).
export function inWeekOf(attendances: AttendanceResponse[], now: Date = new Date()): AttendanceResponse[] {
  const start = weekStart(now);
  return attendances.filter((att) => new Date(att.work_date) >= start);
}

// Attendances whose work day falls in the month of `now`.
export function inMonthOf(attendances: AttendanceResponse[], now: Date = new Date()): AttendanceResponse[] {
  return attendances.filter((att) => {
    const attDate = new Date(att.work_date);
    return attDate.getMonth() === now.getMonth() && attDate.getFullYear() === now.getFullYear();
  });
}

// Newest work day first and, within a day, the latest entry first. Returns a new array.
function sortByEntryDesc(attendances: AttendanceResponse[]): AttendanceResponse[] {
  return [...attendances].sort(
    (a, b) =>
      new Date(b.work_date).getTime() - new Date(a.work_date).getTime() ||
      String(b.entry_time ?? '').localeCompare(String(a.entry_time ?? ''))
  );
}

// Admin panel filters; an empty filter keeps every attendance. Sorted newest first.
export function filterAttendances(
  attendances: AttendanceResponse[],
  { placeId, areaId, userId, startDate, endDate }: AdminAttendanceFilters
): AttendanceResponse[] {
  let filtered = attendances;

  if (placeId) {
    filtered = filtered.filter((att) => att.place.id === placeId);
  }
  if (areaId) {
    filtered = filtered.filter((att) => att.user.area.id === areaId);
  }
  if (userId) {
    filtered = filtered.filter((att) => String(att.user.user_id) === String(userId));
  }
  if (startDate) {
    filtered = filtered.filter((att) => att.work_date.toString() >= startDate);
  }
  if (endDate) {
    filtered = filtered.filter((att) => att.work_date.toString() <= endDate);
  }

  return sortByEntryDesc(filtered);
}

// Employee history range; a custom range applies only once both dates are set. Sorted newest first.
export function filterHistory(
  attendances: AttendanceResponse[],
  range: HistoryRange,
  startDate: string,
  endDate: string,
  now: Date = new Date()
): AttendanceResponse[] {
  let filtered = attendances;

  if (range === 'thisWeek') {
    filtered = inWeekOf(filtered, now);
  } else if (range === 'custom' && startDate && endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    filtered = filtered.filter((att) => {
      const attDate = new Date(att.work_date);
      return attDate >= start && attDate <= end;
    });
  }

  return sortByDateDesc(filtered);
}

export interface AttendanceStats {
  totalHours: string;
  thisWeekHours: string;
  thisMonthHours: string;
  totalRecords: number;
}

// Hour totals shown on the admin panel, with one decimal.
export function attendanceStats(attendances: AttendanceResponse[], now: Date = new Date()): AttendanceStats {
  return {
    totalHours: sumHours(attendances).toFixed(1),
    thisWeekHours: sumHours(inWeekOf(attendances, now)).toFixed(1),
    thisMonthHours: sumHours(inMonthOf(attendances, now)).toFixed(1),
    totalRecords: attendances.length,
  };
}

export type Period = 'today' | 'week' | 'month';

// Local calendar day as `YYYY-MM-DD`, the format of `work_date`.
export function dateKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// Inclusive date range of a period chip: today, the week from Sunday, or the calendar month.
export function periodRange(period: Period, now: Date = new Date()): { startDate: string; endDate: string } {
  if (period === 'week') {
    const start = weekStart(now);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    return { startDate: dateKey(start), endDate: dateKey(end) };
  }
  if (period === 'month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return { startDate: dateKey(start), endDate: dateKey(end) };
  }
  const today = dateKey(now);
  return { startDate: today, endDate: today };
}

// "07:58:12" -> "07:58".
export function shortTime(time: string): string {
  return time.slice(0, 5);
}

export interface TodayStats {
  attendances: number;
  // Attendances of today without an exit yet.
  inShift: number;
  hours: string;
}

// Figures of today shown on the admin KPIs, with one decimal for the hours.
export function todayStats(attendances: AttendanceResponse[], now: Date = new Date()): TodayStats {
  const today = dateKey(now);
  const ofToday = attendances.filter((att) => String(att.work_date).split('T')[0] === today);
  return {
    attendances: ofToday.length,
    inShift: ofToday.filter((att) => !att.exit_time).length,
    hours: sumHours(ofToday).toFixed(1),
  };
}
