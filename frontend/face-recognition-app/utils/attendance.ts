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

  return sortByDateDesc(filtered);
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
