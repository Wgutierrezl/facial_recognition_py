import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { CalendarCheck, Clock, Timer, Users } from 'lucide-react-native';
import { colors, radius, spacing } from '@/constants/theme';
import { shadows } from '@/styles/common';
import { TodayStats } from '@/utils/attendance';

interface KpiGridProps {
  employeeCount: number;
  today: TodayStats;
  onOpenEmployees: () => void;
}

interface KpiProps {
  label: string;
  value: React.ReactNode;
  Icon: typeof Users;
  tint: string;
  background: string;
  onPress?: () => void;
  accessibilityLabel?: string;
}

// Pink pair of the "Horas hoy" KPI; the theme has no pink token.
const pink = { soft: '#FCE7F3', text: '#9D174D' };

// One KPI card: tinted icon tile, big figure, muted label. Pressable when it has `onPress`.
const Kpi: React.FC<KpiProps> = ({ label, value, Icon, tint, background, onPress, accessibilityLabel }) => {
  const content = (
    <>
      <View style={[styles.iconTile, { backgroundColor: background }]}>
        <Icon size={18} color={tint} />
      </View>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
    </>
  );

  if (onPress) {
    return (
      <TouchableOpacity
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        style={styles.card}
      >
        {content}
      </TouchableOpacity>
    );
  }
  return <View style={styles.card}>{content}</View>;
};

// 2x2 KPI grid of the admin panel, pulled up over the indigo header.
const KpiGrid: React.FC<KpiGridProps> = ({ employeeCount, today, onOpenEmployees }) => (
  <View testID="dashboard-kpis" style={styles.grid}>
    <Kpi
      label="Empleados"
      value={employeeCount}
      Icon={Users}
      tint={colors.primaryDark}
      background={colors.primarySoft}
      onPress={onOpenEmployees}
      accessibilityLabel="Ver empleados"
    />
    <Kpi
      label="Asistencias hoy"
      value={today.attendances}
      Icon={CalendarCheck}
      tint={colors.success}
      background={colors.successSoft}
    />
    <Kpi
      label="En turno ahora"
      value={today.inShift}
      Icon={Timer}
      tint={colors.warning}
      background={colors.warningSoft}
    />
    <Kpi label="Horas hoy" value={`${today.hours}h`} Icon={Clock} tint={pink.text} background={pink.soft} />
  </View>
);

const styles = StyleSheet.create({
  // Two columns: each card takes just under half the row, the gap fills the rest.
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginTop: -36,
    marginBottom: spacing.lg,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    paddingVertical: 14,
    paddingHorizontal: 16,
    flexBasis: '46%',
    flexGrow: 1,
    ...shadows.md,
  },
  iconTile: {
    width: 32,
    height: 32,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  value: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.text,
  },
  label: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 2,
  },
});

export default KpiGrid;
