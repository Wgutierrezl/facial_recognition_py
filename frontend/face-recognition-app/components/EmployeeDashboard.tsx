import React from 'react';
import { View, Text, ScrollView, StyleSheet, Pressable } from 'react-native';
import { useAttendanceContext } from './context/AttendanceContext';
import { UserResponse } from '@/functions/models/user';
import { AttendanceResponse } from '@/functions/models/attendance';
import { LogOut, LogIn as LogInIcon } from 'lucide-react-native';
import { colors } from '@/constants/theme';
import { shadows } from '@/styles/common';
import { attendanceStats, sortByDateDesc } from '@/utils/attendance';
import { useTimeFormatter } from '@/hooks/useTimeFormatter';
import Badge, { BadgeTone } from './ui/Badge';
import DashboardHeader from './employee/DashboardHeader';
import ActionButton from './employee/ActionButton';
import AttendanceRow from './employee/AttendanceRow';

interface EmployeeDashboardProps {
  user: UserResponse;
  onLogout: () => void;
  onNavigateToHistory: () => void;
  onSelectSiteForEntry: () => void;
  onMarkExit: () => void;
}

const RECENT_LIMIT = 3;

// Status line and chip of the "Estado de hoy" card, from today's attendance flags.
function todayStatus(
  canMarkExit: boolean,
  finishedToday: boolean,
  open: AttendanceResponse | undefined,
  time: (t: string) => string
): { line: string; label: string; tone: BadgeTone } {
  if (canMarkExit) {
    const line = open ? `En turno desde ${time(open.entry_time)}` : 'En turno';
    return { line, label: 'En turno', tone: 'primary' };
  }
  if (finishedToday) {
    return { line: 'Jornada completada', label: 'Completado', tone: 'success' };
  }
  return { line: 'Sin marcar entrada', label: 'Pendiente', tone: 'warning' };
}

const EmployeeDashboard: React.FC<EmployeeDashboardProps> = ({
  user,
  onLogout,
  onNavigateToHistory,
  onSelectSiteForEntry,
  onMarkExit,
}) => {
  const [currentTime, setCurrentTime] = React.useState(new Date());

  const {
    attendances,
    canMarkEntry,
    canMarkExit,
    finishedToday,
    refreshMyAttendances
  } = useAttendanceContext();

  React.useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  React.useEffect(() => {
    refreshMyAttendances();
  }, [refreshMyAttendances]);

  const { thisWeekHours, thisMonthHours } = React.useMemo(
    () => attendanceStats(attendances),
    [attendances]
  );

  const recent = React.useMemo(
    () => sortByDateDesc(attendances).slice(0, RECENT_LIMIT),
    [attendances]
  );

  const openAttendance = React.useMemo(
    () => sortByDateDesc(attendances).find((att) => att.exit_time === null),
    [attendances]
  );

  const time = useTimeFormatter();
  const status = todayStatus(canMarkExit, finishedToday, openAttendance, time);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <DashboardHeader
        name={user.name}
        placeName={user.place.name}
        now={currentTime}
        onLogout={onLogout}
      />

      {/* Today's status, pulled up over the header */}
      <View style={styles.statusCard}>
        <View style={styles.statusText}>
          <Text style={styles.statusLabel}>Estado de hoy</Text>
          <Text style={styles.statusLine}>{status.line}</Text>
        </View>
        <Badge label={status.label} tone={status.tone} />
      </View>

      <View style={styles.body}>
        {/* Entry and exit */}
        <View style={styles.actions}>
          <ActionButton
            label="Marcar entrada"
            onPress={onSelectSiteForEntry}
            disabled={!canMarkEntry}
            renderIcon={(color) => <LogInIcon size={20} color={color} />}
          />
          <ActionButton
            label="Marcar salida"
            onPress={onMarkExit}
            disabled={!canMarkExit}
            renderIcon={(color) => <LogOut size={20} color={color} />}
          />
        </View>

        {/* Week and month totals */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Esta semana</Text>
            <Text style={styles.statValue}>{thisWeekHours}h</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Este mes</Text>
            <Text style={styles.statValue}>{thisMonthHours}h</Text>
          </View>
        </View>

        {/* Recent records */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Últimos registros</Text>
          <Pressable onPress={onNavigateToHistory} accessibilityRole="link" hitSlop={10}>
            <Text style={styles.link}>Ver historial</Text>
          </Pressable>
        </View>

        {recent.length === 0 ? (
          <Text style={styles.empty}>Aún no tienes registros</Text>
        ) : (
          <View style={styles.recentList}>
            {recent.map((att) => (
              <AttendanceRow key={att.id} attendance={att} />
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingBottom: 32,
  },
  statusCard: {
    marginTop: -44,
    marginHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: 20,
    paddingVertical: 18,
    paddingHorizontal: 20,
    ...shadows.lg,
  },
  statusText: {
    flex: 1,
  },
  statusLabel: {
    fontSize: 13,
    color: colors.textMuted,
  },
  statusLine: {
    marginTop: 2,
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
  },
  body: {
    paddingHorizontal: 20,
    paddingTop: 16,
    gap: 16,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 16,
    ...shadows.sm,
  },
  statLabel: {
    fontSize: 13,
    color: colors.textMuted,
  },
  statValue: {
    marginTop: 4,
    fontSize: 26,
    fontWeight: '800',
    color: colors.text,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  link: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
  },
  recentList: {
    gap: 10,
  },
  empty: {
    fontSize: 14,
    color: colors.textMuted,
  },
});

export default EmployeeDashboard;
