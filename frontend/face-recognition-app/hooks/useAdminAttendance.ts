import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert } from 'react-native';
import { useAdminContext } from '@/components/context/AdminContext';
import { useAuthContext } from '@/components/context/AuthContext';
import { useAttendanceContext } from '@/components/context/AttendanceContext';
import { AttendanceFilter, AttendanceResponse } from '@/functions/models/attendance';
import {
  AdminAttendanceFilters,
  attendanceStats,
  filterAttendances,
  Period,
  periodRange,
  todayStats as computeTodayStats,
} from '@/utils/attendance';

// Attendance data of the admin panel: loads every attendance and the users once,
// applies the panel filters (today by default) and exports the filtered report.
export function useAdminAttendance() {
  const { getAllAttendances } = useAdminContext();
  const { getUsers, users } = useAuthContext();
  const { downloadReport } = useAttendanceContext();

  const [allAttendances, setAllAttendances] = useState<AttendanceResponse[]>([]);
  const [filters, setFilters] = useState<AdminAttendanceFilters>(() => periodRange('today'));

  useEffect(() => {
    const loadData = async () => {
      try {
        const response = await getAllAttendances();
        setAllAttendances(response);
        await getUsers();
      } catch {
        Alert.alert('Error', 'No se pudieron cargar las asistencias');
      }
    };
    loadData();
  }, [getAllAttendances, getUsers]);

  const employees = useMemo(() => users.filter((u) => u.role.name === 'employee'), [users]);

  const attendances = useMemo(() => filterAttendances(allAttendances, filters), [allAttendances, filters]);

  const stats = useMemo(() => attendanceStats(attendances), [attendances]);

  // Today figures follow the place, area and employee filters but not the dates.
  const todayStats = useMemo(
    () =>
      computeTodayStats(
        filterAttendances(allAttendances, { placeId: filters.placeId, areaId: filters.areaId, userId: filters.userId })
      ),
    [allAttendances, filters.placeId, filters.areaId, filters.userId]
  );

  // The period chip whose range matches the date filters, if any.
  const period = useMemo<Period | undefined>(
    () =>
      (['today', 'week', 'month'] as Period[]).find((candidate) => {
        const range = periodRange(candidate);
        return range.startDate === filters.startDate && range.endDate === filters.endDate;
      }),
    [filters.startDate, filters.endDate]
  );

  const setFilter = useCallback(
    <K extends keyof AdminAttendanceFilters>(key: K, value: AdminAttendanceFilters[K]) => {
      setFilters((current) => ({ ...current, [key]: value }));
    },
    []
  );

  // Sets the date filters to a period; `undefined` clears them.
  const setPeriod = useCallback((next: Period | undefined) => {
    const range = next ? periodRange(next) : { startDate: undefined, endDate: undefined };
    setFilters((current) => ({ ...current, ...range }));
  }, []);

  const exportReport = async () => {
    const reportFilters: AttendanceFilter = {
      user_id: filters.userId ?? undefined,
      place_id: filters.placeId ?? undefined,
      area_id: filters.areaId ?? undefined,
      start_date: filters.startDate ? new Date(filters.startDate) : undefined,
      end_date: filters.endDate ? new Date(filters.endDate) : undefined,
    };

    await downloadReport(reportFilters);

    Alert.alert('Exportar', 'Exportando registros filtrados a Excel/CSV...');
  };

  return { employees, filters, setFilter, period, setPeriod, attendances, stats, todayStats, exportReport };
}
