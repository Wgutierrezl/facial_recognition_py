import React, { useState, useMemo } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, StyleSheet } from 'react-native';
import { useAttendanceContext } from './context/AttendanceContext';
import { colors, radius, spacing } from '@/constants/theme';
import { formLabel, input, shadows } from '@/styles/common';
import { filterHistory, HistoryRange, sumHours } from '@/utils/attendance';
import { UserResponse } from '@/functions/models/user';
import ScreenHeader from './employee/ScreenHeader';
import AttendanceRow from './employee/AttendanceRow';

interface EmployeeHistoryProps {
  user: UserResponse;
  onBack: () => void;
}

const filterOptions: { range: HistoryRange; label: string }[] = [
  { range: 'all', label: 'Todos' },
  { range: 'thisWeek', label: 'Esta semana' },
  { range: 'custom', label: 'Personalizado' },
];

const EmployeeHistory: React.FC<EmployeeHistoryProps> = ({ user, onBack }) => {
  const { attendances } = useAttendanceContext();
  const [filterType, setFilterType] = useState<HistoryRange>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const filteredAttendances = useMemo(
    () => filterHistory(attendances, filterType, startDate, endDate),
    [attendances, filterType, startDate, endDate]
  );

  const totalHours = useMemo(() => sumHours(filteredAttendances), [filteredAttendances]);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <ScreenHeader
        title="Mi historial"
        subtitle={`Sede principal · ${user.place.name}`}
        backLabel="Volver al inicio"
        onBack={onBack}
      />

      <View style={styles.body}>
        {/* Totals of the filtered records */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Registros</Text>
            <Text style={styles.statValue}>{filteredAttendances.length}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Horas trabajadas</Text>
            <Text style={styles.statValue}>{`${totalHours.toFixed(1)}h`}</Text>
          </View>
        </View>

        {/* Period chips */}
        <View style={styles.chips}>
          {filterOptions.map(({ range, label }) => {
            const active = filterType === range;
            return (
              <TouchableOpacity
                key={range}
                onPress={() => setFilterType(range)}
                accessibilityState={{ selected: active }}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {filterType === 'custom' && (
          <View style={styles.rangeCard}>
            <View style={styles.dateInputGroup}>
              <Text style={styles.inputLabel}>Fecha inicio</Text>
              <TextInput
                value={startDate}
                onChangeText={setStartDate}
                style={styles.dateInput}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.gray400}
              />
            </View>
            <View style={styles.dateInputGroup}>
              <Text style={styles.inputLabel}>Fecha fin</Text>
              <TextInput
                value={endDate}
                onChangeText={setEndDate}
                style={styles.dateInput}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.gray400}
              />
            </View>
          </View>
        )}

        {/* Attendance list */}
        <Text style={styles.sectionTitle}>Asistencias</Text>
        {filteredAttendances.length === 0 ? (
          <Text style={styles.empty}>No hay registros para mostrar</Text>
        ) : (
          <View style={styles.list}>
            {filteredAttendances.map((item) => (
              <AttendanceRow key={item.id} attendance={item} />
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
    paddingBottom: spacing.xxl,
  },
  body: {
    paddingHorizontal: 20,
    paddingTop: 20,
    gap: spacing.lg,
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.md,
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
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textMuted,
  },
  chipTextActive: {
    color: colors.white,
  },
  rangeCard: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 16,
    gap: spacing.md,
    ...shadows.sm,
  },
  dateInputGroup: {
    gap: spacing.xs,
  },
  inputLabel: {
    ...formLabel,
    marginBottom: 0,
  },
  dateInput: {
    ...input,
    minHeight: 48,
    paddingHorizontal: spacing.md,
    fontSize: 15,
    color: colors.text,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  list: {
    gap: 10,
  },
  empty: {
    fontSize: 14,
    color: colors.textMuted,
  },
});

export default EmployeeHistory;
