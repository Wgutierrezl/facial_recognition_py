import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Building2, Calendar, Clock, Users } from 'lucide-react-native';
import { colors, radius, spacing } from '@/constants/theme';
import { stat } from '@/styles/common';
import { AttendanceStats } from '@/utils/attendance';

interface StatsGridProps {
  employeeCount: number;
  stats: AttendanceStats;
}

interface KpiProps {
  label: string;
  value: React.ReactNode;
  // Draws the icon in the given tint; the tile behind it uses `background`.
  Icon: typeof Users;
  tint: string;
  background: string;
}

// One KPI card of style A: tinted icon tile, big figure, muted label.
const Kpi: React.FC<KpiProps> = ({ label, value, Icon, tint, background }) => (
  <View style={styles.card}>
    <View style={[styles.iconTile, { backgroundColor: background }]}>
      <Icon size={18} color={tint} />
    </View>
    <Text style={styles.value}>{value}</Text>
    <Text style={styles.label}>{label}</Text>
  </View>
);

// Headline figures of the admin panel, computed on the filtered attendances.
const StatsGrid: React.FC<StatsGridProps> = ({ employeeCount, stats }) => (
  <View style={styles.grid}>
    <Kpi
      label="Empleados"
      value={employeeCount}
      Icon={Users}
      tint={colors.primaryDark}
      background={colors.primarySoft}
    />
    <Kpi
      label="Horas Esta Semana"
      value={`${stats.thisWeekHours}h`}
      Icon={Clock}
      tint={colors.success}
      background={colors.successSoft}
    />
    <Kpi
      label="Horas Este Mes"
      value={`${stats.thisMonthHours}h`}
      Icon={Calendar}
      tint={colors.warning}
      background={colors.warningSoft}
    />
    <Kpi
      label="Total Registros"
      value={stats.totalRecords}
      Icon={Building2}
      tint={colors.gray700}
      background={colors.gray100}
    />
  </View>
);

const styles = StyleSheet.create({
  // Two columns: each card takes just under half the row, the gap fills the rest.
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  card: {
    ...stat.card,
    flexBasis: '46%',
    flexGrow: 1,
  },
  iconTile: {
    width: 32,
    height: 32,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  value: {
    ...stat.value,
    fontSize: 24,
  },
  label: {
    ...stat.label,
    marginBottom: 0,
    marginTop: 2,
  },
});

export default StatsGrid;
