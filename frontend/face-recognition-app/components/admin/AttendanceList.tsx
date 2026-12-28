import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Download } from 'lucide-react-native';
import { colors, radius, spacing } from '@/constants/theme';
import { shadows } from '@/styles/common';
import { AttendanceResponse } from '@/functions/models/attendance';
import { dateKey, Period } from '@/utils/attendance';
import { formatDate } from '@/utils/date';
import { useTimeFormatter } from '@/hooks/useTimeFormatter';
import Badge from '../ui/Badge';
import Pager, { usePagedList } from '../ui/Pager';
import UserAvatar from '../ui/UserAvatar';

const PAGE_SIZE = 10;

const TITLES: Record<Period, string> = {
  today: 'Asistencias de hoy',
  week: 'Asistencias de la semana',
  month: 'Asistencias del mes',
};

interface AttendanceListProps {
  attendances: AttendanceResponse[];
  // Active period chip; names the section.
  period?: Period;
  // Downloads the Excel report of the filtered attendances.
  onExport: () => void;
}

// "Entrada 07:58 · HQ" while in shift, "07:30 – 12:05 · HQ" once finished (times in
// the organization format); days other than today start with the date.
function subtitle(attendance: AttendanceResponse, today: string, time: (t: string) => string): string {
  const times = attendance.exit_time
    ? `${time(attendance.entry_time)} – ${time(attendance.exit_time)}`
    : `Entrada ${time(attendance.entry_time)}`;
  const line = `${times} · ${attendance.place.name}`;
  const day = String(attendance.work_date).split('T')[0];
  return day === today ? line : `${formatDate(day)} · ${line}`;
}

// One attendance: photo, employee, times and place, status chip.
const AttendanceRow: React.FC<{ attendance: AttendanceResponse; today: string }> = ({ attendance, today }) => {
  const finished = Boolean(attendance.exit_time);
  const time = useTimeFormatter();
  return (
    <View style={styles.row}>
      <UserAvatar userId={attendance.user.user_id} name={attendance.user.name} size={40} />
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>
          {attendance.user.name}
        </Text>
        <Text style={styles.muted} numberOfLines={1}>
          {subtitle(attendance, today, time)}
        </Text>
      </View>
      <Badge label={finished ? 'Completo' : 'En turno'} tone={finished ? 'success' : 'warning'} />
    </View>
  );
};

// Filtered attendances of every employee, 10 per page, with the Excel export in the
// section header. Any change of the list (filters, period) goes back to the first page.
const AttendanceList: React.FC<AttendanceListProps> = ({ attendances, period, onExport }) => {
  const today = dateKey(new Date());
  const paged = usePagedList(attendances, PAGE_SIZE);
  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">
          {period ? TITLES[period] : 'Asistencias'} <Text style={styles.count}>({attendances.length})</Text>
        </Text>
        <TouchableOpacity
          onPress={onExport}
          accessibilityRole="button"
          accessibilityLabel="Exportar reporte Excel"
          style={styles.exportButton}
        >
          <Download size={16} color={colors.primaryDark} />
          <Text style={styles.exportText}>Exportar</Text>
        </TouchableOpacity>
      </View>

      {attendances.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>No hay registros para mostrar</Text>
        </View>
      ) : (
        paged.items.map((attendance, index) => (
          <AttendanceRow key={attendance.id || `attendance-${index}`} attendance={attendance} today={today} />
        ))
      )}

      <Pager {...paged} />
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
    gap: 10,
    marginBottom: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  count: {
    fontWeight: '500',
    color: colors.textMuted,
  },
  exportButton: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
  },
  exportText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  row: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    ...shadows.sm,
  },
  body: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  muted: {
    fontSize: 12,
    color: colors.textMuted,
  },
  empty: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    alignItems: 'center',
    paddingVertical: spacing.xxl,
    ...shadows.sm,
  },
  emptyText: {
    fontSize: 14,
    color: colors.textMuted,
  },
});

export default AttendanceList;
