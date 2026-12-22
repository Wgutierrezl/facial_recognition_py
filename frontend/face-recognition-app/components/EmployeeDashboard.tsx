import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useAttendanceContext } from './context/AttendanceContext';
import { UserResponse } from '@/functions/models/user';
import {
  LogOut,
  History,
  MapPin,
  Briefcase,
  LogIn as LogInIcon,
  AlertTriangle,
  ChevronRight,
} from 'lucide-react-native';
import { colors, radius, spacing } from '@/constants/theme';
import { card, screen, stat } from '@/styles/common';
import { attendanceStats } from '@/utils/attendance';
import AppHeader from './ui/AppHeader';
import Badge, { BadgeTone } from './ui/Badge';
import Button from './ui/Button';

interface EmployeeDashboardProps {
  user: UserResponse;
  onLogout: () => void;
  onNavigateToHistory: () => void;
  onSelectSiteForEntry: () => void;
  onMarkExit: () => void;
}

// Chip and caption of the "Estado de hoy" card, from today's attendance flags.
function todayStatus(canMarkExit: boolean, finishedToday: boolean): {
  label: string;
  tone: BadgeTone;
  caption: string;
} {
  if (canMarkExit) {
    return { label: 'En turno', tone: 'primary', caption: 'Dentro - Trabajando' };
  }
  if (finishedToday) {
    return { label: 'Completado', tone: 'success', caption: 'Jornada finalizada' };
  }
  return { label: 'Sin marcar', tone: 'warning', caption: 'Fuera - Sin Registro' };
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

  const formattedTime = currentTime.toLocaleTimeString('es-ES', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const formattedDate = currentTime.toLocaleDateString('es-ES', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const status = todayStatus(canMarkExit, finishedToday);

  return (
    <View style={styles.container}>
      <AppHeader
        name={user.name}
        subtitle={user.area.name}
        avatarColor={colors.blue600}
        onLogout={onLogout}
      />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Clock */}
        <View style={styles.clockCard}>
          <Text style={styles.clockTime}>{formattedTime}</Text>
          <Text style={styles.clockDate}>{formattedDate}</Text>

          <View style={styles.infoRow}>
            <View style={styles.infoChip}>
              <MapPin size={16} color={colors.primaryDark} />
              <View>
                <Text style={styles.infoLabel}>Sede Actual</Text>
                <Text style={styles.infoValue}>{user.place.name}</Text>
              </View>
            </View>
            <View style={styles.infoChip}>
              <Briefcase size={16} color={colors.primaryDark} />
              <View>
                <Text style={styles.infoLabel}>Área</Text>
                <Text style={styles.infoValue}>{user.area.name}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Today's status */}
        <View style={styles.statusCard}>
          <View style={styles.statusHeader}>
            <Text style={styles.sectionTitle}>Estado de hoy</Text>
            <Badge label={status.label} tone={status.tone} />
          </View>
          <Text style={styles.statusCaption}>{status.caption}</Text>
          {finishedToday && (
            <Text style={styles.statusHint}>Vuelve mañana para registrar tu entrada</Text>
          )}
        </View>

        {/* Actions */}
        <View style={styles.actionButtons}>
          {canMarkEntry && (
            <Button
              label="Marcar Entrada"
              onPress={onSelectSiteForEntry}
              icon={<LogInIcon size={22} color={colors.white} />}
            />
          )}

          {canMarkExit && (
            <Button
              label="Marcar Salida"
              variant="danger"
              onPress={onMarkExit}
              icon={<LogOut size={22} color={colors.white} />}
            />
          )}

          <TouchableOpacity onPress={onNavigateToHistory} style={styles.historyRow}>
            <View style={styles.historyIcon}>
              <History size={22} color={colors.primary} />
            </View>
            <View style={styles.historyBody}>
              <Text style={styles.historyTitle}>Mi Historial</Text>
              <Text style={styles.historySubtitle}>Ver registro de asistencias</Text>
            </View>
            <ChevronRight size={20} color={colors.textMuted} />
          </TouchableOpacity>
        </View>

        {/* Week and month totals */}
        <View style={styles.statsRow}>
          <View style={[stat.card, styles.statCard]}>
            <Text style={stat.label}>Esta semana</Text>
            <Text style={stat.value}>{thisWeekHours}h</Text>
          </View>
          <View style={[stat.card, styles.statCard]}>
            <Text style={stat.label}>Este mes</Text>
            <Text style={stat.value}>{thisMonthHours}h</Text>
          </View>
        </View>

        {/* Warning */}
        <View style={styles.warningCard}>
          <AlertTriangle size={22} color={colors.warning} />
          <View style={styles.warningBody}>
            <Text style={styles.warningTitle}>
              ⚠️ Verificación Facial Obligatoria
            </Text>
            <Text style={styles.warningText}>
              Todas las acciones de entrada y salida requieren verificación facial.
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    ...screen,
  },
  scrollContent: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  clockCard: {
    ...card,
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xl,
  },
  clockTime: {
    fontSize: 52,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -1,
    fontVariant: ['tabular-nums'],
  },
  clockDate: {
    marginTop: spacing.xs,
    fontSize: 15,
    color: colors.textMuted,
    textTransform: 'capitalize',
  },
  infoRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.xl,
    alignSelf: 'stretch',
  },
  infoChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  infoLabel: {
    fontSize: 12,
    color: colors.textMuted,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  statusCard: {
    ...card,
    padding: spacing.lg,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  statusCaption: {
    marginTop: spacing.sm,
    fontSize: 14,
    color: colors.textMuted,
  },
  statusHint: {
    marginTop: spacing.xs,
    fontSize: 13,
    color: colors.textMuted,
  },
  actionButtons: {
    gap: spacing.lg,
  },
  historyRow: {
    ...card,
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  historyIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  historyBody: {
    flex: 1,
  },
  historyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  historySubtitle: {
    fontSize: 13,
    color: colors.textMuted,
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.lg,
  },
  statCard: {
    flex: 1,
  },
  warningCard: {
    flexDirection: 'row',
    gap: spacing.md,
    backgroundColor: colors.warningSoft,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  warningBody: {
    flex: 1,
  },
  warningTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.warning,
    marginBottom: spacing.xs,
  },
  warningText: {
    fontSize: 13,
    color: colors.warning,
  },
});

export default EmployeeDashboard;
