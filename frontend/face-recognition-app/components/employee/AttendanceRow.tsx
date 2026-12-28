import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AttendanceResponse } from '@/functions/models/attendance';
import { colors } from '@/constants/theme';
import { shadows } from '@/styles/common';
import { dateTile } from '@/utils/date';
import { useTimeFormatter } from '@/hooks/useTimeFormatter';
import Badge from '../ui/Badge';
import DateTile from './DateTile';

// Worked hours with one decimal and a comma, e.g. "9,1 h".
export function formatHours(hours: number): string {
  return `${hours.toFixed(1).replace('.', ',')} h`;
}

// Attendance line of the dashboard and the history: date tile, place, entry–exit times and hours.
const AttendanceRow: React.FC<{ attendance: AttendanceResponse }> = ({ attendance }) => {
  const time = useTimeFormatter();
  const tile = dateTile(attendance.work_date);
  const exit = attendance.exit_time ? time(attendance.exit_time) : '--:--';
  const finished = attendance.exit_time !== null && attendance.total_hours !== null;

  return (
    <View style={styles.row}>
      <DateTile day={tile.day} month={tile.month} />
      <View style={styles.body}>
        <Text style={styles.place} numberOfLines={1}>{attendance.place.name}</Text>
        <Text style={styles.times}>{`${time(attendance.entry_time)} – ${exit}`}</Text>
      </View>
      {finished ? (
        <Badge label={formatHours(attendance.total_hours ?? 0)} tone="success" />
      ) : (
        <Badge label="En curso" tone="primary" />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
    ...shadows.sm,
  },
  body: {
    flex: 1,
  },
  place: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  times: {
    marginTop: 2,
    fontSize: 13,
    color: colors.textMuted,
  },
});

export default AttendanceRow;
