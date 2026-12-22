import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing } from '@/constants/theme';
import { card } from '@/styles/common';
import { AttendanceResponse } from '@/functions/models/attendance';
import { formatDate } from '@/utils/date';
import Badge from '../ui/Badge';

interface AttendanceListProps {
  attendances: AttendanceResponse[];
}

// Up to two initials of a name, e.g. "Ana María Gómez" -> "AM".
const initials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('');

// One attendance of the admin list: employee, place, date, times, status and hours.
const AttendanceRow: React.FC<{ attendance: AttendanceResponse }> = ({ attendance }) => {
  const finished = Boolean(attendance.exit_time);
  return (
    <View style={styles.row}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{initials(attendance.user.name)}</Text>
      </View>

      <View style={styles.body}>
        <View style={styles.topLine}>
          <Text style={styles.name} numberOfLines={1}>{attendance.user.name}</Text>
          <Badge label={finished ? 'Completo' : 'En turno'} tone={finished ? 'success' : 'warning'} />
        </View>
        <Text style={styles.muted}>{attendance.user.area.name}</Text>
        <Text style={styles.muted}>
          {attendance.place.name} · {formatDate(attendance.work_date)}
        </Text>

        <View style={styles.times}>
          <Text style={styles.muted}>
            Entrada <Text style={styles.time}>{attendance.entry_time}</Text>
          </Text>
          <Text style={styles.muted}>
            Salida <Text style={styles.time}>{attendance.exit_time || '-'}</Text>
          </Text>
          {attendance.total_hours ? (
            <Text style={styles.hours}>{attendance.total_hours.toFixed(2)}h</Text>
          ) : null}
        </View>
      </View>
    </View>
  );
};

// Filtered attendances of every employee, one white card per record.
const AttendanceList: React.FC<AttendanceListProps> = ({ attendances }) => (
  <View style={styles.section}>
    <Text style={styles.sectionTitle}>Registros de Asistencia ({attendances.length})</Text>

    {attendances.length === 0 ? (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>No hay registros para mostrar</Text>
      </View>
    ) : (
      attendances.map((attendance, index) => (
        <AttendanceRow key={attendance.id || `attendance-${index}`} attendance={attendance} />
      ))
    )}
  </View>
);

const styles = StyleSheet.create({
  section: {
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
  },
  row: {
    ...card,
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.lg,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: colors.primaryDark,
    fontWeight: '700',
    fontSize: 15,
  },
  body: {
    flex: 1,
    gap: 2,
  },
  topLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  name: {
    flexShrink: 1,
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  muted: {
    fontSize: 13,
    color: colors.textMuted,
  },
  times: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  time: {
    fontWeight: '600',
    color: colors.text,
  },
  hours: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  empty: {
    ...card,
    alignItems: 'center',
    paddingVertical: spacing.xxl,
    borderRadius: radius.lg,
  },
  emptyText: {
    fontSize: 14,
    color: colors.textMuted,
  },
});

export default AttendanceList;
