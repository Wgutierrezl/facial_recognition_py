import React from 'react';
import { Text, View } from 'react-native';
import { styles } from '@/styles/AdminDashboardStyles';
import { AttendanceResponse } from '@/functions/models/attendance';
import { formatDate } from '@/utils/date';
import HoursBadge from '../ui/HoursBadge';

interface AttendanceListProps {
  attendances: AttendanceResponse[];
}

// One attendance of the admin list: employee, place, date, times and hours.
const AttendanceRow: React.FC<{ attendance: AttendanceResponse; last: boolean }> = ({ attendance, last }) => (
  <View style={last ? styles.attendanceItemContainer : styles.attendanceItemContainerWithBorder}>
    <View style={styles.attendanceItemUser}>
      <Text style={styles.attendanceItemUserName}>{attendance.user.name}</Text>
      <Text style={styles.attendanceItemUserArea}>{attendance.user.area.name}</Text>
    </View>

    <View style={styles.attendanceItemInfo}>
      <Text style={styles.attendanceItemPlace}>{attendance.place.name}</Text>
      <Text style={styles.attendanceItemDate}>{formatDate(attendance.work_date)}</Text>
    </View>

    <View style={styles.attendanceItemTimes}>
      <View style={styles.attendanceItemTimeBlock}>
        <Text style={styles.attendanceItemTimeLabel}>Entrada</Text>
        <Text style={styles.attendanceItemTimeValue}>{attendance.entry_time}</Text>
      </View>
      <View style={styles.attendanceItemTimeBlock}>
        <Text style={styles.attendanceItemTimeLabel}>Salida</Text>
        <Text style={styles.attendanceItemTimeValue}>{attendance.exit_time || '-'}</Text>
      </View>
    </View>

    <HoursBadge totalHours={attendance.total_hours} variant="pill" />
  </View>
);

// Card with the filtered attendances of every employee.
const AttendanceList: React.FC<AttendanceListProps> = ({ attendances }) => (
  <View style={styles.attendanceList}>
    <View style={styles.attendanceListHeaderSection}>
      <Text style={styles.attendanceListHeaderTitle}>
        Registros de Asistencia ({attendances.length})
      </Text>
    </View>

    {attendances.length === 0 ? (
      <View style={styles.attendanceEmptyState}>
        <Text style={styles.attendanceEmptyStateText}>No hay registros para mostrar</Text>
      </View>
    ) : (
      <View>
        {attendances.map((attendance, index) => (
          <AttendanceRow
            key={attendance.id || `attendance-${index}`}
            attendance={attendance}
            last={index === attendances.length - 1}
          />
        ))}
      </View>
    )}
  </View>
);

export default AttendanceList;
