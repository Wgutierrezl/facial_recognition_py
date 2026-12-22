import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert } from 'react-native';
import { useAdminContext } from '@/components/context/AdminContext';
import { useAuthContext } from '@/components/context/AuthContext';
import { useAttendanceContext } from '@/components/context/AttendanceContext';
import { AttendanceFilter, AttendanceResponse } from '@/functions/models/attendance';
import { AdminAttendanceFilters, attendanceStats, filterAttendances } from '@/utils/attendance';

// Attendance data of the admin panel: loads every attendance and the users once,
// applies the panel filters and exports the filtered report.
export function useAdminAttendance() {
  const { getAllAttendances } = useAdminContext();
  const { getUsers, users } = useAuthContext();
  const { downloadReport } = useAttendanceContext();

  const [allAttendances, setAllAttendances] = useState<AttendanceResponse[]>([]);
  const [filters, setFilters] = useState<AdminAttendanceFilters>({});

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

  const setFilter = useCallback(
    <K extends keyof AdminAttendanceFilters>(key: K, value: AdminAttendanceFilters[K]) => {
      setFilters((current) => ({ ...current, [key]: value }));
    },
    []
  );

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

  return { employees, filters, setFilter, attendances, stats, exportReport };
}
